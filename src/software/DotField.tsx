import { useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { bays, bell, calendar, COUNT, field, hourglass, matrix } from './formations'

/** Requests per second at the peak of the CalenAI load test. */
const RATE = 179.6

/** ?poster=0 or ?poster=1 freezes the opening shot for scripts/posters.mjs. */
const poster = new URLSearchParams(location.search).get('poster')

const vertexShader = /* glsl */ `
  attribute vec4 a0, a1, a2, a3, a4, a5;
  attribute vec2 aSeed; // order, random
  uniform float uStage, uTime, uServed, uSize, uCalm;
  uniform vec2 uPointer;
  varying float vAccent, vFade;

  vec4 formation(int k) {
    if (k == 0) return a0;
    if (k == 1) return a1;
    if (k == 2) return a2;
    if (k == 3) return a3;
    if (k == 4) return a4;
    return a5;
  }

  // Resolves motion. Returns position, and accent in w.
  vec4 pose(vec4 f) {
    float motion = floor(f.w);
    float accent = fract(f.w) / .99;
    vec3 p = f.xyz;
    if (motion == 1.) {
      float t = fract(aSeed.y + uTime * .55);
      p.y = .15 - t * t * 1.9;
      p.xz *= 1. + t;
    } else if (motion == 2.) {
      // One beat every 1.6 units, travelling left to right.
      float x = fract((p.x - uTime * 1.5) / 1.65) - .5;
      p.y += .62 * exp(-pow(x * 26., 2.)) - .24 * exp(-pow((x - .07) * 30., 2.)) + .1 * exp(-pow((x + .2) * 14., 2.));
    } else if (motion == 3.) {
      float wave = sin(p.x * .9 + uTime * .5) * .22 + sin(p.z * 1.3 - uTime * .38 + p.x * .4) * .16;
      float served = step(aSeed.x, uServed);
      float fresh = served * exp(-(uServed - aSeed.x) * 90.);
      float near = exp(-dot(p.xz - uPointer, p.xz - uPointer) * 1.1);
      p.y += wave + fresh * .9 + near * .45;
      accent = max(served, near);
    }
    return vec4(p, accent);
  }

  void main() {
    int k = int(floor(uStage));
    float t = fract(uStage);
    // Dots leave at different times, so shapes pour into each other.
    float lag = aSeed.y * .45;
    float e = smoothstep(lag, lag + .55, t);
    vec4 a = pose(formation(k));
    vec4 b = pose(formation(min(k + 1, 5)));
    vec4 p = mix(a, b, e);
    float mid = e * (1. - e) * 4. * (1. - uCalm);
    float ang = aSeed.y * 40.;
    p.xyz += vec3(cos(ang), sin(ang * 1.7), sin(ang)) * mid * (.35 + aSeed.y * .7);

    vec4 mv = modelViewMatrix * vec4(p.xyz, 1.);
    vAccent = p.w;
    vFade = smoothstep(17., 9., -mv.z);
    gl_PointSize = uSize * (1. + .3 * step(.9, vAccent)) / -mv.z;
    gl_Position = projectionMatrix * mv;
  }`

const fragmentShader = /* glsl */ `
  varying float vAccent, vFade;
  void main() {
    float d = length(gl_PointCoord - .5);
    float alpha = smoothstep(.5, .38, d);
    if (alpha < .05) discard;
    vec3 rest = vec3(.66, .69, .78), accent = vec3(.122, .208, .902);
    gl_FragColor = vec4(mix(rest, accent, vAccent), alpha * mix(.35, 1., max(vFade, vAccent * .6)));
  }`

/** Camera tilt and turn for each formation. */
const poses = [
  { tilt: 0.34, turn: -0.14, size: 1 },
  { tilt: 0.12, turn: -0.38, size: 0.9 },
  { tilt: 0.16, turn: 0, size: 1.0 },
  { tilt: 0.5, turn: 0.68, size: 0.84 },
  { tilt: 0.14, turn: 0.25, size: 0.98 },
  { tilt: 0.08, turn: -0.22, size: 1 },
]

function Dots({ stage, counter, calm }: { stage: RefObject<number>; counter: RefObject<HTMLElement | null>; calm: boolean }) {
  const { size, gl, camera, pointer } = useThree()
  const group = useRef<THREE.Group>(null)
  const served = useRef(calm || poster === '1' ? 1 : poster === '0' ? 0 : 0.04)
  const current = useRef(stage.current)
  const spot = useMemo(() => new THREE.Vector2(99, 99), [])

  const [geometry, material] = useMemo(() => {
    const g = new THREE.BufferGeometry()
    ;[field, calendar, hourglass, matrix, bays, bell].forEach((f, i) => g.setAttribute(`a${i}`, new THREE.BufferAttribute(f(), 4)))
    const seed = new Float32Array(COUNT * 2)
    for (let i = 0; i < COUNT; i++) {
      seed[i * 2] = i / COUNT
      seed[i * 2 + 1] = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1
    }
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 2))
    // three needs a position attribute to know how many points to draw.
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3))
    const m = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uStage: { value: 0 },
        uTime: { value: 0 },
        uServed: { value: 0 },
        uSize: { value: 40 },
        uCalm: { value: calm ? 1 : 0 },
        uPointer: { value: spot },
      },
    })
    return [g, m]
  }, [calm, spot])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const u = material.uniforms
    if (!calm && !poster) {
      u.uTime.value += dt
      served.current = Math.min(1, served.current + (dt * RATE) / COUNT)
    }
    u.uServed.value = served.current
    if (counter.current) counter.current.textContent = Math.floor(served.current * COUNT).toLocaleString('en-US')

    current.current += (stage.current - current.current) * (calm ? 1 : Math.min(1, dt * 7))
    const s = Math.min(4.9999, Math.max(0, current.current))
    u.uStage.value = s

    const wide = size.width > 900
    const k = Math.floor(s)
    const f = THREE.MathUtils.smoothstep(s - k, 0, 1)
    const a = poses[k]
    const b = poses[k + 1]
    const mixed = (key: 'tilt' | 'turn' | 'size') => THREE.MathUtils.lerp(a[key], b[key], f)
    const hero = 1 - THREE.MathUtils.smoothstep(s, 0, 1)

    const g = group.current!
    const sway = calm || poster ? 0 : 1
    g.rotation.x = mixed('tilt') - pointer.y * 0.05 * sway
    g.rotation.y = mixed('turn') + (pointer.x * 0.12 + Math.sin(u.uTime.value * 0.25) * 0.09) * sway * (1 - hero * 0.7)

    const cam = camera as THREE.PerspectiveCamera
    const fit = wide ? 1 : Math.min(1, size.width / 610)
    g.scale.setScalar(mixed('size') * THREE.MathUtils.lerp(fit * 0.82, wide ? 1.12 : 0.8, hero))
    // The figure sits right of the text on wide screens, above it on narrow ones.
    const halfW = Math.tan((cam.fov * Math.PI) / 360) * cam.position.z * cam.aspect
    g.position.x = wide ? THREE.MathUtils.lerp(halfW * 0.44, halfW * 0.42, hero) : 0
    g.position.y = wide ? THREE.MathUtils.lerp(0.25, -2.35, hero) : THREE.MathUtils.lerp(1.75, -2.5, hero)
    u.uSize.value = (size.height / 900) * gl.getPixelRatio() * (wide ? 38 : 34)

    // Pointer position on the field, for the first formation.
    if (hero > 0.5 && !calm && !poster && state.pointer.lengthSq() > 0) {
      const ray = state.raycaster
      ray.setFromCamera(pointer, cam)
      g.updateMatrixWorld()
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0).transformDirection(g.matrixWorld))
      plane.setFromNormalAndCoplanarPoint(plane.normal, g.getWorldPosition(new THREE.Vector3()))
      const hit = ray.ray.intersectPlane(plane, new THREE.Vector3())
      if (hit) {
        g.worldToLocal(hit)
        spot.lerp(new THREE.Vector2(hit.x, hit.z), 0.15)
      }
    }
  })

  return (
    <group ref={group}>
      <points geometry={geometry} material={material} frustumCulled={false} />
    </group>
  )
}

export default function DotField(props: { stage: RefObject<number>; counter: RefObject<HTMLElement | null>; calm: boolean; active: boolean; onReady: () => void }) {
  const { active, onReady, ...rest } = props
  return (
    <Canvas
      dpr={[1, 2]}
      flat
      linear
      gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: 38, near: 0.1, far: 60, position: [0, 0, 11] }}
      frameloop={active ? 'always' : 'never'}
      eventSource={document.documentElement}
      eventPrefix="client"
      onCreated={() => requestAnimationFrame(onReady)}
    >
      <Dots {...rest} />
    </Canvas>
  )
}
