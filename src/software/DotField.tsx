import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { buildBeads, LAST, RATE } from './beads'
import { COUNT } from './formations'

/** Tilt, turn and size of each formation, in page order. */
const poses = [
  { tilt: 0.34, turn: -0.14, size: 1 },
  { tilt: 0.3, turn: -0.5, size: 0.88 },
  { tilt: 0.3, turn: 0, size: 0.96 },
  { tilt: 0.5, turn: 0.68, size: 0.84 },
  { tilt: 0.3, turn: 0.42, size: 0.94 },
  { tilt: 0.3, turn: -0.42, size: 0.96 },
  { tilt: 0.34, turn: -0.55, size: 0.9 },
  { tilt: 0.36, turn: -0.62, size: 0.92 },
  { tilt: 0.42, turn: 0, size: 0.92 },
  { tilt: 0.26, turn: -0.46, size: 0.92 },
]

/** Sideways drag turns the figure. Vertical drags still scroll the page. */
function useSpin(area: RefObject<HTMLElement | null>) {
  const spin = useRef({ angle: 0, speed: 0, held: false })
  useEffect(() => {
    const el = area.current
    if (!el) return
    let x = 0
    const down = (e: PointerEvent) => {
      if (e.button || (e.target as Element).closest('a, button, article, h1')) return
      if (e.pointerType === 'mouse') e.preventDefault()
      x = e.clientX
      spin.current.held = true
      el.classList.add('is-dragging')
    }
    const move = (e: PointerEvent) => {
      if (!spin.current.held) return
      spin.current.speed = (e.clientX - x) * 0.008
      spin.current.angle += spin.current.speed
      x = e.clientX
    }
    const up = () => {
      spin.current.held = false
      el.classList.remove('is-dragging')
    }
    el.addEventListener('pointerdown', down)
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
    }
  }, [area])
  return spin
}

interface Props {
  stage: RefObject<number>
  counter: RefObject<HTMLElement | null>
  area: RefObject<HTMLElement | null>
  calm: boolean
}

function Figure({ stage, counter, area, calm }: Props) {
  const { size, gl, camera, pointer } = useThree()
  const group = useRef<THREE.Group>(null)
  const served = useRef(calm ? 1 : 0.04)
  const current = useRef(stage.current)
  const spin = useSpin(area)
  const { geometry, beads, shadow, uniforms: u } = useMemo(buildBeads, [])
  useEffect(
    () => () => {
      geometry.dispose()
      beads.dispose()
      shadow.dispose()
    },
    [geometry, beads, shadow],
  )

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    if (!calm) {
      u.uTime.value += dt
      served.current = Math.min(1, served.current + (dt * RATE) / COUNT)
    }
    u.uCalm.value = calm ? 1 : 0
    u.uServed.value = served.current
    u.uCut.value.z = 0
    if (counter.current) counter.current.textContent = Math.floor(served.current * COUNT).toLocaleString('en-US')

    current.current += (stage.current - current.current) * (calm ? 1 : Math.min(1, dt * 7))
    if (Math.abs(stage.current - current.current) < 0.001) current.current = stage.current
    const s = THREE.MathUtils.clamp(calm ? Math.round(current.current) : current.current, 0, LAST)
    u.uStage.value = s

    const wide = size.width > 900
    const k = Math.min(Math.floor(s), LAST - 1)
    const f = THREE.MathUtils.smoothstep(s - k, 0, 1)
    const mixed = (key: 'tilt' | 'turn' | 'size') => THREE.MathUtils.lerp(poses[k][key], poses[k + 1][key], f)
    const hero = 1 - THREE.MathUtils.smoothstep(s, 0, 1)

    // Let go and it keeps turning, then settles back to its best side.
    const sp = spin.current
    if (!sp.held) {
      sp.angle += sp.speed
      sp.speed *= Math.exp(-dt * 3)
      sp.angle = Math.atan2(Math.sin(sp.angle), Math.cos(sp.angle)) * Math.exp(-dt * 0.55)
    }

    const g = group.current!
    const sway = calm ? 0 : 1 - hero * 0.7
    g.rotation.x = mixed('tilt') - pointer.y * 0.06 * sway
    g.rotation.y = mixed('turn') + (pointer.x * 0.2 + Math.sin(u.uTime.value * 0.4) * 0.24) * sway + sp.angle * (1 - hero)

    const cam = camera as THREE.PerspectiveCamera
    const fit = wide ? 1 : Math.min(1, size.width / 640)
    g.scale.setScalar(mixed('size') * THREE.MathUtils.lerp(fit * 0.82, wide ? 1.12 : 0.8, hero))
    // The figure sits right of the text on wide screens, above it on narrow ones.
    const half = Math.tan((cam.fov * Math.PI) / 360) * cam.position.z
    g.position.x = wide ? half * cam.aspect * THREE.MathUtils.lerp(0.46, 0.42, hero) : 0
    g.position.y = wide ? THREE.MathUtils.lerp(0.2, -2.35, hero) : THREE.MathUtils.lerp(half * 0.5, -2.5, hero)
    u.uPx.value = (size.height * gl.getPixelRatio()) / (2 * Math.tan((cam.fov * Math.PI) / 360))
    u.uRadius.value = THREE.MathUtils.lerp(0.04, 0.034, hero)
    u.uFloor.value = -2.75 - hero * 4

    // Pointer position on the field, for the first formation.
    if (hero > 0.5 && !calm && pointer.lengthSq() > 0) {
      state.raycaster.setFromCamera(pointer, cam)
      g.updateMatrixWorld()
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0).transformDirection(g.matrixWorld))
      plane.setFromNormalAndCoplanarPoint(plane.normal, g.getWorldPosition(new THREE.Vector3()))
      const hit = state.raycaster.ray.intersectPlane(plane, new THREE.Vector3())
      if (hit) {
        g.worldToLocal(hit)
        u.uPointer.value.lerp(new THREE.Vector2(hit.x, hit.z), 0.15)
      }
    }
  })

  return (
    <group ref={group}>
      <points geometry={geometry} material={shadow} frustumCulled={false} />
      <points geometry={geometry} material={beads} frustumCulled={false} />
    </group>
  )
}

export default function DotField({ active, onReady, ...rest }: Props & { active: boolean; onReady: () => void }) {
  return (
    <Canvas
      dpr={[1, 2]}
      flat
      linear
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ fov: 38, near: 0.1, far: 60, position: [0, 0, 11] }}
      frameloop={active ? 'always' : 'never'}
      eventSource={document.documentElement}
      eventPrefix="client"
      onCreated={({ gl }) => {
        gl.setClearColor('#ffffff')
        requestAnimationFrame(onReady)
      }}
    >
      <Figure {...rest} />
    </Canvas>
  )
}
