import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import { Font, type FontData } from 'three/examples/jsm/loaders/FontLoader.js'
import { Hero } from '../game/island/Hero'
import { Landmarks } from '../game/island/Landmarks'
import { Listener } from '../game/island/Listener'
import { Scenery } from '../game/island/Scenery'
import { cutGLSL, outlineMaterial, toonMaterial } from '../game/island/materials'
import { emitPulse, uniforms, world } from '../game/island/world'
import { buildBeads } from '../software/beads'
import archivo from './letters-archivo.json'
import dela from './letters-dela.json'

const LINES = ['Jaipreeth', 'Balla']

/** Both lines of the name as one solid, each line centred. */
function nameGeometries(font: unknown, size: number, depth: number, spacing: number, swell = 0) {
  const face = new Font(font as FontData)
  return LINES.map((text, i) => {
    const g = new TextGeometry(text, { font: face, size, depth, curveSegments: 7, bevelEnabled: true, bevelSize: size * 0.018 + swell, bevelThickness: size * 0.03 + swell, bevelSegments: 2 })
    g.computeBoundingBox()
    const { min, max } = g.boundingBox!
    g.translate(-(min.x + max.x) / 2, -i * spacing, -depth / 2)
    return g
  })
}

function blockMaterial(front: string, side: string) {
  return new THREE.ShaderMaterial({
    uniforms: { uCut: uniforms.uCut, uRes: uniforms.uRes, uFront: { value: new THREE.Color(front).convertLinearToSRGB() }, uSide: { value: new THREE.Color(side).convertLinearToSRGB() } },
    vertexShader: /* glsl */ `
      varying vec3 vN, vP;
      void main() {
        vN = normalize(mat3(modelMatrix) * normal);
        vec4 w = modelMatrix * vec4(position, 1.);
        vP = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${cutGLSL}
      uniform vec3 uFront, uSide;
      varying vec3 vN, vP;
      void main() {
        cutAway(-1.);
        vec3 n = normalize(vN);
        float light = .5 + .5 * dot(n, normalize(vec3(-.5, .7, .5)));
        vec3 view = normalize(cameraPosition - vP);
        float rim = pow(1. - max(0., dot(n, view)), 3.);
        vec3 col = mix(uSide * (.5 + .75 * light), uFront * (.82 + .3 * light), smoothstep(.6, .85, n.z));
        gl_FragColor = vec4(col + rim * .12, 1.);
      }`,
  })
}

/** The same name in the same place, once for each world. The slash decides which one shows. */
function Name() {
  const group = useRef<THREE.Group>(null)
  const { size } = useThree()
  const parts = useMemo(() => {
    const toon = [toonMaterial({ color: '#ffffff', tone: 1, glow: true }), toonMaterial({ color: '#ff4b3e', tone: 0.35 })]
    const block = blockMaterial('#1f35e6', '#93a0ff')
    return {
      manga: nameGeometries(dela, 4.5, 1.7, 5.3),
      // Fatter letters turned inside out make the ink line.
      edges: nameGeometries(dela, 4.5, 1.7, 5.3, 0.17),
      clean: nameGeometries(archivo, 4.7, 1.7, 5.3),
      toon,
      block,
      ink: outlineMaterial(0),
    }
  }, [])

  useFrame(({ pointer }) => {
    const g = group.current!
    const t = uniforms.uTime.value
    const wide = size.width / size.height > 1
    g.rotation.y = 0.1 + pointer.x * 0.28 + Math.sin(t * 0.5) * 0.09
    g.rotation.x = 0.12 - pointer.y * 0.12
    g.position.set(wide ? 5.4 : 0, (wide ? 13.6 : 17.6) + Math.sin(t * 0.9) * 0.18, wide ? 6 : 0)
    g.scale.setScalar(wide ? Math.min(0.86, size.width / size.height / 1.85) : Math.min(1, (size.width / size.height) * 1.36))
  })

  return (
    <group ref={group}>
      {parts.manga.map((g, i) => (
        <group key={i}>
          <mesh geometry={g} material={parts.toon} />
          <mesh geometry={parts.edges[i]} material={parts.ink} />
        </group>
      ))}
      {parts.clean.map((g, i) => (
        <mesh key={i} geometry={g} material={parts.block} />
      ))}
    </group>
  )
}

/** The load-test field, laid out where the sea would be. */
function Beads() {
  const { size, gl, camera } = useThree()
  const { geometry, beads, uniforms: u } = useMemo(buildBeads, [])
  useEffect(
    () => () => {
      geometry.dispose()
      beads.dispose()
    },
    [geometry, beads],
  )
  useFrame(() => {
    const cam = camera as THREE.PerspectiveCamera
    u.uTime.value = uniforms.uTime.value * 1.4
    // Fills with colour in step with the island.
    u.uServed.value = uniforms.uSky.value * 1.02
    u.uPx.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan((cam.fov * Math.PI) / 360))
    u.uRadius.value = 0.032
    u.uFog.value.set(45, 110)
  })
  return <points geometry={geometry} material={beads} frustumCulled={false} scale={[8, 7, 9]} position={[6, 0.4, -8]} />
}

export interface GateState {
  /** Where the slash is, as a fraction of the screen, and how far it leans. */
  cut: number
  slant: number
  aim: { x: number; y: number } | null
}

function Director({ state, calm }: { state: RefObject<GateState>; calm: boolean }) {
  const { camera, size, gl } = useThree()
  const last = useRef(-100)
  useFrame(({ pointer }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    uniforms.uTime.value += dt
    const t = uniforms.uTime.value
    const wide = size.width / size.height > 1
    const { cut, slant } = state.current
    uniforms.uDpr.value = gl.getPixelRatio()
    gl.getDrawingBufferSize(uniforms.uRes.value)
    uniforms.uCut.value.set(cut + slant, cut - slant, 1, wide ? 0 : 1)
    uniforms.uFlash.value = 0
    uniforms.uZones.value.forEach((z) => (z.z = 0))
    uniforms.uFocus.value.forEach((z) => (z.z = 0))

    if (calm) uniforms.uFull.value = uniforms.uSky.value = 1
    else {
      uniforms.uFull.value = 0
      if (t > world.nextPulse) {
        world.nextPulse = t + 10
        last.current = t
        emitPulse(1, 6, 46)
      }
      const age = t - last.current
      const swell = age < 8.5 ? Math.min(1, age / 1.6) * (1 - THREE.MathUtils.smoothstep(age, 5.6, 7.8)) : 0
      uniforms.uSky.value += (swell - uniforms.uSky.value) * Math.min(1, dt * 3)
    }

    const cam = camera as THREE.PerspectiveCamera
    const a = calm ? 0.1 : 0.1 + pointer.x * 0.1 + Math.sin(t * 0.15) * 0.05
    const r = wide ? 43 : 66
    cam.position.set(Math.sin(a) * r, (wide ? 11 : 17) - (calm ? 0 : pointer.y * 1.6), Math.cos(a) * r)
    cam.lookAt(0, wide ? 7.4 : 7, 0)
    // Slide the island towards its own side of the slash.
    cam.setViewOffset(size.width, size.height, wide ? size.width * 0.1 : 0, wide ? 0 : size.height * 0.1, size.width, size.height)
  })
  return null
}

export default function GateScene({ state, calm, onReady }: { state: RefObject<GateState>; calm: boolean; onReady: () => void }) {
  return (
    <Canvas
      className="gate-scene"
      dpr={[1, 1.75]}
      flat
      linear
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ fov: 34, near: 0.5, far: 700, position: [4, 11, 43] }}
      eventSource={document.documentElement}
      eventPrefix="client"
      onCreated={({ gl }) => {
        gl.setClearColor('#ffffff')
        requestAnimationFrame(() => requestAnimationFrame(onReady))
      }}
    >
      <Director state={state} calm={calm} />
      <Scenery />
      <Landmarks />
      <Hero />
      <Listener />
      <Beads />
      <Name />
    </Canvas>
  )
}
