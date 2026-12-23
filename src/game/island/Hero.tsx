import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { tour } from './shots'
import { heightAt, solids, surfaceAt, surfaceGain } from './terrain'
import { Shape } from './Toon'
import { makeNoise, uniforms, useIsland, world } from './world'

const capsule = new THREE.CapsuleGeometry(0.5, 0.7, 6, 14)
const ball = new THREE.SphereGeometry(0.5, 18, 14)
const spike = new THREE.ConeGeometry(0.5, 1.4, 7)
const cloth = new THREE.BoxGeometry(1, 1, 1)
const collar = new THREE.TorusGeometry(0.5, 0.2, 8, 18)

/** Position, tilt and size of each lock of hair. */
const hair: [number, number, number, number, number, number][] = [
  [0, 0.2, -0.05, 0, 0, 0.2],
  [0.13, 0.17, -0.04, 0, -0.75, 0.19],
  [-0.13, 0.17, -0.04, 0, 0.75, 0.19],
  [0.05, 0.13, -0.16, -1.1, -0.2, 0.2],
  [-0.08, 0.06, -0.18, -1.6, 0.2, 0.2],
  [0.1, 0.14, 0.13, 1.5, -0.5, 0.15],
  [-0.05, 0.16, 0.14, 1.4, 0.4, 0.16],
]

const SPEED = 4.4
const SNEAK = 1.9

export function Hero() {
  const root = useRef<THREE.Group>(null)
  const body = useRef<THREE.Group>(null)
  const legs = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)]
  const arms = [useRef<THREE.Group>(null), useRef<THREE.Group>(null)]
  const tail = [useRef<THREE.Group>(null), useRef<THREE.Group>(null), useRef<THREE.Group>(null)]
  const stride = useRef(0)

  useFrame((_, rawDt) => {
    const dt = world.freeze > 0 ? 0 : Math.min(rawDt, 0.05)
    const p = world.player
    const playing = useIsland.getState().playing
    let mx = 0
    let mz = 0

    if (playing) {
      const k = world.keys
      const ix = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0)
      const iz = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0)
      if (ix || iz) {
        world.target = null
        const len = Math.hypot(ix, iz)
        const c = Math.cos(world.yaw)
        const s = Math.sin(world.yaw)
        mx = (ix * c + iz * s) / len
        mz = (iz * c - ix * s) / len
      } else if (world.target) {
        const dx = world.target.x - p.x
        const dz = world.target.z - p.z
        const d = Math.hypot(dx, dz)
        if (d < 0.25) world.target = null
        else {
          mx = dx / d
          mz = dz / d
        }
      }
    }

    const sneaking = world.keys.has('shift')
    const goal = mx || mz ? (sneaking ? SNEAK : SPEED) : 0
    p.speed += (goal - p.speed) * Math.min(1, dt * 12)

    if (mx || mz) {
      const want = Math.atan2(mx, mz)
      let diff = want - p.angle
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      p.angle += diff * Math.min(1, dt * 12)
    }

    if (!playing) {
      // Turns to face you while you read about it.
      const want = Math.round(tour.smooth) === 1 ? -0.2 : Math.PI
      p.angle += Math.atan2(Math.sin(want - p.angle), Math.cos(want - p.angle)) * Math.min(1, dt * 5)
    }

    let vx = mx * p.speed
    let vz = mz * p.speed
    if (p.knock > 0) {
      p.knock -= dt
      vx = p.kx * 9
      vz = p.kz * 9
    }

    // Slide along the shoreline and around tree trunks instead of sticking.
    const walkable = (x: number, z: number) => heightAt(x, z) > 0.02
    if (walkable(p.x + vx * dt, p.z)) p.x += vx * dt
    if (walkable(p.x, p.z + vz * dt)) p.z += vz * dt
    for (const s of solids) {
      const dx = p.x - s.x
      const dz = p.z - s.z
      const d = Math.hypot(dx, dz)
      if (d < s.r && d > 0) {
        p.x = s.x + (dx / d) * s.r
        p.z = s.z + (dz / d) * s.r
      }
    }
    p.y += (heightAt(p.x, p.z) - p.y) * Math.min(1, dt * 14)
    uniforms.uPlayer.value.set(p.x, p.y, p.z)

    if (goal) {
      p.step += dt * p.speed
      if (p.step > 1.5) {
        p.step = 0
        makeNoise(p.x, p.z, (sneaking ? 0.35 : 1.9) * surfaceGain[surfaceAt(p.x, p.z)])
      }
    }

    // Pose
    const t = uniforms.uTime.value
    stride.current += dt * p.speed * 2.7
    const run = p.speed / SPEED
    const swing = Math.sin(stride.current)
    root.current!.position.set(p.x, p.y, p.z)
    root.current!.rotation.y = p.angle
    body.current!.position.y = 0.5 + Math.abs(Math.cos(stride.current)) * 0.07 * run + Math.sin(t * 2) * 0.008
    body.current!.rotation.x = 0.24 * run
    legs[0].current!.rotation.x = swing * 0.95 * run
    legs[1].current!.rotation.x = -swing * 0.95 * run
    arms[0].current!.rotation.x = run > 0.7 ? 1.15 + swing * 0.2 : -swing * 0.6 * run
    arms[1].current!.rotation.x = run > 0.7 ? 1.15 - swing * 0.2 : swing * 0.6 * run
    tail.forEach((ref, i) => {
      const flutter = Math.sin(t * (5 + run * 7) - i * 0.9)
      ref.current!.rotation.x = (i === 0 ? 0.4 + run * 0.9 : 0.05) + flutter * (0.1 + 0.1 * run)
      ref.current!.rotation.y = flutter * 0.18
    })
  })

  const coat = '#2b2a5e'
  const skin = '#b97a5b'
  return (
    <group ref={root} scale={1.25}>
      <group ref={body}>
        <Shape geo={capsule} color={coat} tone={0.35} ink={0.02} scale={[0.32, 0.36, 0.26]} position={[0, 0.02, 0]} />
        <group position={[0, 0.42, 0]}>
          <Shape geo={ball} color={skin} tone={1} ink={0.02} scale={[0.36, 0.36, 0.35]} />
          <Shape geo={ball} color="#1c1826" tone={0} ink={0.012} scale={[0.39, 0.32, 0.38]} position={[0, 0.06, -0.045]} />
          {hair.map(([x, y, z, rx, rz, s], i) => (
            <Shape key={i} geo={spike} color="#1c1826" tone={0} ink={0} scale={s} position={[x, y, z]} rotation={[rx, 0, rz]} />
          ))}
          {[-0.075, 0.075].map((x) => (
            <Shape key={x} geo={ball} color="#16121f" tone={0} ink={0} scale={[0.045, 0.085, 0.03]} position={[x, -0.03, 0.165]} />
          ))}
        </group>
        <Shape geo={collar} color="#ff4b3e" tone={0.55} ink={0.015} scale={[0.3, 0.3, 0.42]} position={[0, 0.24, 0]} rotation={[Math.PI / 2, 0, 0]} />
        <group ref={tail[0]} position={[0.05, 0.25, -0.13]}>
          <Shape geo={cloth} color="#ff4b3e" tone={0.55} ink={0.012} scale={[0.15, 0.32, 0.03]} position={[0, -0.16, 0]} />
          <group ref={tail[1]} position={[0, -0.31, 0]}>
            <Shape geo={cloth} color="#ff4b3e" tone={0.55} ink={0.012} scale={[0.16, 0.3, 0.03]} position={[0, -0.15, 0]} />
            <group ref={tail[2]} position={[0, -0.29, 0]}>
              <Shape geo={cloth} color="#ff4b3e" tone={0.55} ink={0.012} scale={[0.18, 0.26, 0.03]} position={[0, -0.13, 0]} />
            </group>
          </group>
        </group>
        {[-1, 1].map((side, i) => (
          <group key={side} ref={arms[i]} position={[side * 0.19, 0.17, 0]}>
            <Shape geo={capsule} color={coat} tone={0.35} ink={0.015} scale={[0.1, 0.18, 0.1]} position={[0, -0.13, 0]} />
            <Shape geo={ball} color={skin} tone={1} ink={0.012} scale={0.1} position={[0, -0.3, 0]} />
          </group>
        ))}
        {[-1, 1].map((side, i) => (
          <group key={side} ref={legs[i]} position={[side * 0.08, -0.2, 0]}>
            <Shape geo={capsule} color="#4a4660" tone={0.25} ink={0.015} scale={[0.12, 0.2, 0.12]} position={[0, -0.14, 0]} />
            <Shape geo={ball} color="#ffc93c" tone={0.8} ink={0.015} scale={[0.13, 0.1, 0.2]} position={[0, -0.29, 0.03]} />
          </group>
        ))}
      </group>
    </group>
  )
}
