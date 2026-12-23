import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { landmarks } from '../../data/games'
import { Hero } from './Hero'
import { Landmarks } from './Landmarks'
import { Listener } from './Listener'
import { Scenery } from './Scenery'
import { Creature } from './Creature'
import { shots, tour } from './shots'
import { heightAt } from './terrain'
import { sound } from './sound'
import { echo, emitPulse, isStorm, uniforms, useIsland, world } from './world'

/** ?poster=colour (or manga) freezes the opening shot for scripts/posters.mjs. */
const poster = new URLSearchParams(location.search).get('poster')

const GAME_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', ' ']

function Director({ still }: { still: boolean }) {
  const { camera, size, gl } = useThree()
  const look = useMemo(() => new THREE.Vector3(0, 1.5, 0), [])
  const want = useMemo(() => new THREE.Vector3(), [])
  const bigPulse = useRef(-100)
  const blend = useRef(0)
  const focus = useRef(0)
  const chapter = useRef(0)

  const idle = useMemo(() => new THREE.Vector3(), [])
  const next = useMemo(() => new THREE.Vector3(), [])
  const lookA = useMemo(() => new THREE.Vector3(), [])
  const lookB = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    world.freeze = Math.max(0, world.freeze - rawDt)
    if (world.freeze === 0) uniforms.uTime.value += dt
    const t = uniforms.uTime.value
    const ui = useIsland.getState()
    uniforms.uDpr.value = gl.getPixelRatio()
    uniforms.uCut.value.z = 0

    // Colour
    const all = ui.found.length === landmarks.length
    if (poster || still) {
      uniforms.uFull.value = uniforms.uSky.value = poster === 'manga' ? 0 : 1
    } else {
      if (!ui.playing && !all && tour.chapter === 0 && t > world.nextPulse) {
        world.nextPulse = t + 11
        bigPulse.current = t
        emitPulse(1, 6, 46)
      }
      const age = t - bigPulse.current
      const swell = age < 8.5 ? Math.min(1, age / 1.4) * (1 - THREE.MathUtils.smoothstep(age, 5.6, 7.8)) : 0
      const sky = all || tour.chapter > 0 ? 1 : ui.playing ? 0.08 + (ui.found.length / landmarks.length) * 0.7 : swell
      uniforms.uSky.value += (sky - uniforms.uSky.value) * Math.min(1, dt * 3)
      uniforms.uFull.value = all ? Math.min(1, uniforms.uFull.value + dt) : 0
    }
    uniforms.uZones.value.forEach((z, i) => {
      const goal = ui.found.includes(landmarks[i].id) ? 5.2 : 0
      z.z += (goal - z.z) * Math.min(1, dt * 2)
    })

    // Each part of the page brings its own patch of island into colour.
    if (!poster) tour.smooth += (tour.progress - tour.smooth) * (still ? 1 : Math.min(1, dt * 5))
    tour.chapter = ui.playing ? 0 : Math.round(tour.smooth)
    if (tour.chapter !== chapter.current) {
      chapter.current = tour.chapter
      focus.current = 1 - focus.current
      const { at, colour } = shots[tour.chapter]
      uniforms.uFocus.value[focus.current].set(at[0], at[1], 0)
      if (colour) emitPulse(at[0], at[1], 14)
    }
    uniforms.uFocus.value.forEach((f, i) => {
      const goal = i === focus.current ? shots[tour.chapter].colour : 0
      f.z += (goal - f.z) * Math.min(1, dt * (goal ? 2.4 : 1.6))
    })

    // Weather
    if (ui.playing) {
      if (t > world.stormAt) {
        world.stormUntil = t + 6
        world.stormAt = t + 34
        sound.thunder()
      }
      if (isStorm() !== ui.storm) useIsland.setState({ storm: isStorm() })
      if (ui.noise > 0.005) useIsland.setState({ noise: Math.max(0, ui.noise - dt * 0.9) })
    }
    const since = 6 - (world.stormUntil - t)
    uniforms.uFlash.value = !still && isStorm() && (since < 0.09 || (since > 0.2 && since < 0.27)) ? 1 : 0

    // Camera
    const cam = camera as THREE.PerspectiveCamera
    const wide = size.width / size.height > 1.1
    blend.current += ((ui.playing ? 1 : 0) - blend.current) * Math.min(1, dt * 2.6)
    const b = THREE.MathUtils.smoothstep(blend.current, 0, 1)
    const p = world.player

    const s = still ? Math.round(tour.smooth) : Math.min(tour.smooth, shots.length - 1)
    const i = Math.min(Math.floor(s), shots.length - 2)
    const f = s - i
    const frame = (n: number, pos: THREE.Vector3, target: THREE.Vector3) => {
      const { at, from, look: up } = shots[n]
      const ground = Math.max(0, heightAt(at[0], at[1]))
      // Slow orbit, so there is always parallax.
      const turn = poster || still ? 0 : n === 0 ? Math.sin(t * 0.09) * 0.22 : Math.sin(t * 0.22 + n) * 0.13
      const far = n === 0 ? (wide ? 1 : 1.43) : wide ? 1 : 1.42
      const c = Math.cos(turn)
      const sn = Math.sin(turn)
      pos.set(at[0] + (from[0] * c + from[2] * sn) * far, (n === 0 ? 0 : ground) + from[1] * far, at[1] + (from[2] * c - from[0] * sn) * far)
      pos.y = Math.max(pos.y, heightAt(pos.x, pos.z) + 0.9)
      target.set(at[0], (n === 0 ? 0 : ground) + up, at[1])
      return { shift: n === 0 ? -0.13 : shots[n].side === 'right' ? -0.21 : 0.21, drop: n === 0 ? -0.16 : 0.23, fov: n === 0 ? 34 : 40 }
    }
    const A = frame(i, idle, lookA)
    const B = frame(i + 1, next, lookB)
    // Fly over the trees between places, not through them.
    const hop = Math.sin(f * Math.PI) * Math.min(9, idle.distanceTo(next) * 0.32)
    idle.lerp(next, f)
    idle.y += hop
    lookA.lerp(lookB, f)
    if (!poster && !still) {
      idle.x += state.pointer.x * 0.5
      idle.y += state.pointer.y * 0.25
    }

    if (ui.playing && (p.speed > 1.5 && world.keys.size)) {
      // Drift behind the player, but only when they are steering sideways.
      const k = world.keys
      const side = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0)
      world.yaw -= side * dt * 0.75
    }
    const back = wide ? 9.5 : 12
    const follow = new THREE.Vector3(p.x + Math.sin(world.yaw) * back, p.y + 5.4, p.z + Math.cos(world.yaw) * back)
    follow.y = Math.max(follow.y, heightAt(follow.x, follow.z) + 1.6)
    want.lerpVectors(idle, follow, b)
    cam.position.lerp(want, ui.playing && b > 0.95 ? Math.min(1, dt * 7) : 1)
    if (world.freeze > 0) {
      cam.position.x += (Math.random() - 0.5) * 0.35
      cam.position.y += (Math.random() - 0.5) * 0.35
    }
    look.set(p.x, p.y + 1.1, p.z).lerp(lookA, 1 - b)
    cam.lookAt(look)
    const fov = THREE.MathUtils.lerp(THREE.MathUtils.lerp(A.fov, B.fov, f), 46, b)
    // The subject sits beside the card on wide screens, and above it on phones.
    const sx = wide ? THREE.MathUtils.lerp(A.shift, B.shift, f) * (1 - b) : 0
    const sy = wide ? 0 : THREE.MathUtils.lerp(A.drop, B.drop, f) * (1 - b)
    cam.fov = fov
    cam.setViewOffset(size.width, size.height, sx * size.width, sy * size.height, size.width, size.height)
  })
  return null
}

function Input() {
  const { gl, camera, size } = useThree()
  const playing = useIsland((s) => s.playing)

  useEffect(() => {
    if (!playing) return
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase()
      if (k === 'escape') return useIsland.getState().setPlaying(false)
      if (!GAME_KEYS.includes(k)) return
      // Let buttons and links on the card keep the space bar.
      if (k === ' ' && (e.target as HTMLElement).closest?.('a, button')) return
      e.preventDefault()
      if (k === ' ') {
        if (!e.repeat) echo()
      } else world.keys.add(k)
    }
    const up = (e: KeyboardEvent) => world.keys.delete(e.key.toLowerCase())
    const clear = () => world.keys.clear()
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    addEventListener('blur', clear)
    return () => {
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
      removeEventListener('blur', clear)
      clear()
    }
  }, [playing])

  useEffect(() => {
    if (!playing) return
    const el = gl.domElement
    let from: { x: number; y: number; yaw: number; moved: boolean } | null = null
    const ray = new THREE.Raycaster()

    const start = (e: PointerEvent) => {
      from = { x: e.clientX, y: e.clientY, yaw: world.yaw, moved: false }
      el.setPointerCapture(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (!from) return
      const dx = e.clientX - from.x
      if (Math.hypot(dx, e.clientY - from.y) > 10) from.moved = true
      if (from.moved) world.yaw = from.yaw - dx * 0.006
    }
    const end = (e: PointerEvent) => {
      const tap = from && !from.moved
      from = null
      if (!tap) return
      const box = el.getBoundingClientRect()
      ray.setFromCamera(
        new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2),
        camera,
      )
      // March along the ray until it goes under the ground.
      const pt = new THREE.Vector3()
      for (let d = 1; d < 60; d += 0.15) {
        ray.ray.at(d, pt)
        if (pt.y < Math.max(0, heightAt(pt.x, pt.z))) {
          world.target = { x: pt.x, z: pt.z }
          return
        }
      }
    }
    el.addEventListener('pointerdown', start)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', end)
    return () => {
      el.removeEventListener('pointerdown', start)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', end)
    }
  }, [playing, gl, camera, size])

  return null
}

export default function Island({ still, onReady }: { still: boolean; onReady: () => void }) {
  const playing = useIsland((s) => s.playing)
  return (
    <Canvas
      className={playing ? 'island is-playing' : 'island'}
      dpr={[1, 1.75]}
      flat
      linear
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{ fov: 34, near: 0.5, far: 700, position: [5, 11, 42] }}
      onCreated={({ gl }) => {
        gl.setClearColor('#fbfbf7')
        // One frame for the shaders to compile, one to be on screen.
        requestAnimationFrame(() => requestAnimationFrame(onReady))
      }}
    >
      <Director still={still} />
      <Input />
      <Scenery />
      <Landmarks />
      <Hero />
      <Listener />
      <Creature />
    </Canvas>
  )
}
