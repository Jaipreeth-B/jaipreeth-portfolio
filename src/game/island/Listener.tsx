import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { heightAt, solids } from './terrain'
import { Shape } from './Toon'
import { sound } from './sound'
import { emitPulse, uniforms, useIsland, world, MAX_HEALTH, START } from './world'

const ball = new THREE.SphereGeometry(0.5, 20, 14)
const horn = new THREE.ConeGeometry(0.5, 1, 9)
const leg = new THREE.CylinderGeometry(0.5, 0.18, 1, 8)

const SPEEDS = { patrol: 1.3, investigate: 2.7, search: 1.5, chase: 3.7, retreat: 3.4 }

/** Eyeless, so it only knows what it hears. */
export function Listener() {
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const ears = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)]
  const legs = useRef<(THREE.Group | null)[]>([])
  const last = useRef('patrol')
  const stride = useRef(0)

  useFrame((_, rawDt) => {
    const dt = world.freeze > 0 ? 0 : Math.min(rawDt, 0.05)
    const c = world.creature
    const p = world.player
    const ui = useIsland.getState()
    c.timer += dt

    const toPlayer = Math.hypot(p.x - c.x, p.z - c.z)
    const toTarget = Math.hypot(c.tx - c.x, c.tz - c.z)

    const wander = (range: number) => {
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2
        const x = c.x + Math.cos(a) * range
        const z = c.z + Math.sin(a) * range
        if (heightAt(x, z) > 0.6 && Math.hypot(x - START.x, z - START.z) > 5) {
          c.tx = x
          c.tz = z
          return
        }
      }
      c.tx = 0
      c.tz = 0
    }

    switch (c.state) {
      case 'patrol':
        if (toTarget < 0.6 || c.timer > 7) {
          wander(6)
          c.timer = 0
        }
        break
      case 'investigate':
        if (ui.playing && toPlayer < 3.4 && p.speed > 1) c.state = 'chase'
        else if (toTarget < 0.7 || c.timer > 9) {
          c.state = 'search'
          c.timer = 0
          wander(2.5)
        }
        break
      case 'search':
        if (toTarget < 0.5) wander(2.5)
        if (ui.playing && toPlayer < 2.4 && p.speed > 1) c.state = 'chase'
        else if (c.timer > 6) c.state = 'patrol'
        break
      case 'chase':
        // It follows the last footstep. Stand still and it loses you.
        if (c.timer > 2.6) {
          c.state = 'search'
          c.timer = 0
        }
        break
      case 'retreat':
        if (c.timer > 4) c.state = 'patrol'
        break
    }

    if (ui.playing && c.state !== 'retreat' && toPlayer < 1.05 && p.knock <= 0) {
      const d = toPlayer || 1
      p.kx = (p.x - c.x) / d
      p.kz = (p.z - c.z) / d
      p.knock = 0.28
      world.freeze = 0.14
      world.target = null
      sound.hit()
      const health = ui.health - 1
      emitPulse(p.x, p.z, 7)
      if (health <= 0) {
        p.x = START.x
        p.z = START.z
        p.knock = 0
      }
      useIsland.setState({ health: health <= 0 ? MAX_HEALTH : health, hit: ui.hit + 1 })
      c.state = 'retreat'
      c.timer = 0
      c.tx = c.x - p.kx * 9
      c.tz = c.z - p.kz * 9
    }

    if (c.state !== last.current) {
      if (c.state === 'chase' || (c.state === 'investigate' && last.current !== 'chase')) sound.alert()
      last.current = c.state
      if (ui.playing) useIsland.setState({ creature: c.state })
    }

    const speed = SPEEDS[c.state]
    const dx = c.tx - c.x
    const dz = c.tz - c.z
    const d = Math.hypot(dx, dz)
    if (d > 0.2) {
      const nx = c.x + (dx / d) * speed * dt
      const nz = c.z + (dz / d) * speed * dt
      if (heightAt(nx, nz) > 0.1) {
        c.x = nx
        c.z = nz
      } else wander(5)
      for (const s of solids) {
        const sx = c.x - s.x
        const sz = c.z - s.z
        const sd = Math.hypot(sx, sz)
        const gap = s.r + 0.4
        if (sd < gap && sd > 0) {
          c.x = s.x + (sx / sd) * gap
          c.z = s.z + (sz / sd) * gap
        }
      }
      const want = Math.atan2(dx, dz)
      const diff = Math.atan2(Math.sin(want - c.angle), Math.cos(want - c.angle))
      c.angle += diff * Math.min(1, dt * 5)
      stride.current += dt * speed * 3.2
    }

    const t = uniforms.uTime.value
    const alert = c.state === 'chase' ? 1 : c.state === 'investigate' ? 0.6 : 0
    root.current!.position.set(c.x, heightAt(c.x, c.z), c.z)
    root.current!.rotation.y = c.angle
    body.current!.position.y = 0.95 + Math.sin(stride.current * 2) * 0.05
    body.current!.rotation.x = 0.12 + alert * 0.18
    ears.forEach((e, i) => {
      const side = i ? 1 : -1
      e.current!.rotation.z = side * (-0.7 + alert * 0.45) + Math.sin(t * (alert ? 14 : 3) + i) * 0.07
    })
    legs.current.forEach((l, i) => {
      if (l) l.rotation.x = Math.sin(stride.current + (i % 2 ? Math.PI : 0) + Math.floor(i / 2) * 0.8) * 0.55
    })
  })

  const hide = '#3a2350'
  return (
    <group ref={root}>
      <group ref={body}>
        <Shape geo={ball} color={hide} tone={0.12} scale={[1.05, 0.95, 1.5]} />
        <Shape geo={ball} color={hide} tone={0.12} scale={[0.85, 0.75, 0.85]} position={[0, 0.22, 0.75]} />
        <Shape geo={ball} color="#ff6f7d" tone={0.75} ink={0.02} scale={[0.6, 0.2, 0.25]} position={[0, 0.08, 1.08]} />
        {[-0.18, -0.06, 0.06, 0.18].map((x) => (
          <Shape key={x} geo={horn} color="#fff4e2" tone={1} ink={0.012} scale={[0.09, 0.17, 0.09]} position={[x, 0.15, 1.16]} rotation={[Math.PI, 0, 0]} />
        ))}
        {[-1, 1].map((side, i) => (
          <group key={side} ref={ears[i]} position={[side * 0.26, 0.46, 0.7]}>
            <Shape geo={ball} color={hide} tone={0.12} scale={[0.36, 1.25, 0.16]} position={[0, 0.55, 0]} />
            <Shape geo={ball} color="#ff8fa3" tone={0.85} ink={0} scale={[0.22, 0.95, 0.1]} position={[0, 0.55, 0.06]} />
          </group>
        ))}
        {[-0.45, 0, 0.45].map((z) => (
          <Shape key={z} geo={horn} color="#ffc93c" tone={0.9} ink={0.02} scale={[0.2, 0.45, 0.2]} position={[0, 0.6 - Math.abs(z) * 0.2, -z - 0.15]} rotation={[-0.3, 0, 0]} />
        ))}
      </group>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <group key={i} ref={(g) => void (legs.current[i] = g)} position={[(i % 2 ? 1 : -1) * 0.42, 0.75, 0.45 - Math.floor(i / 2) * 0.45]}>
          <Shape geo={leg} color="#2a1a3d" tone={0.05} ink={0.02} scale={[0.26, 0.8, 0.26]} position={[0, -0.38, 0]} />
        </group>
      ))}
    </group>
  )
}
