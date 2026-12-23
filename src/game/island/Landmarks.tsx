import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { landmarks, type LandmarkId } from '../../data/games'
import { useBoard } from '../board'
import { heightAt } from './terrain'
import { Shape } from './Toon'
import { uniforms, useIsland } from './world'

const box = new THREE.BoxGeometry(1, 1, 1)
const pole = new THREE.CylinderGeometry(0.5, 0.5, 1, 14)
const ball = new THREE.SphereGeometry(0.5, 20, 14)
const cone = new THREE.ConeGeometry(0.5, 1, 14)
const ring = new THREE.TorusGeometry(0.5, 0.12, 10, 28)
const bellShape = new THREE.LatheGeometry(
  [
    [0, 1.3], [0.22, 1.28], [0.4, 1.12], [0.47, 0.8], [0.52, 0.4], [0.62, 0.1], [0.72, 0], [0.62, 0],
  ]
    .reverse()
    .map(([x, y]) => new THREE.Vector2(x, y)),
  24,
)
const boulder = new THREE.DodecahedronGeometry(0.95, 0)
const tent = new THREE.CylinderGeometry(0.02, 1.1, 1.3, 4)

function Bell() {
  const bell = useRef<THREE.Group>(null)
  useFrame(() => {
    if (bell.current) bell.current.rotation.z = Math.sin(uniforms.uTime.value * 1.5) * 0.12
  })
  const wood = '#c8443a'
  return (
    <group rotation={[0, 0.25, 0]}>
      <Shape geo={box} color="#b9a5a5" scale={[3, 0.3, 2.2]} position={[0, 0.1, 0]} />
      {[-1.05, 1.05].map((x) => (
        <Shape key={x} geo={pole} color={wood} tone={0.55} scale={[0.26, 3.2, 0.26]} position={[x, 1.7, 0]} rotation={[0, 0, x * -0.05]} />
      ))}
      <Shape geo={box} color={wood} tone={0.55} scale={[2.7, 0.18, 0.24]} position={[0, 2.75, 0]} />
      <Shape geo={box} color="#33305e" tone={0.25} scale={[3.5, 0.2, 0.6]} position={[0, 3.32, 0]} />
      <Shape geo={box} color="#33305e" tone={0.25} scale={[0.5, 0.2, 0.6]} position={[-1.85, 3.43, 0]} rotation={[0, 0, -0.35]} />
      <Shape geo={box} color="#33305e" tone={0.25} scale={[0.5, 0.2, 0.6]} position={[1.85, 3.43, 0]} rotation={[0, 0, 0.35]} />
      <group ref={bell} position={[0, 2.66, 0]}>
        <Shape geo={bellShape} color="#ffc93c" tone={0.8} position={[0, -1.42, 0]} />
      </group>
    </group>
  )
}

/** The health bar from the game: five moons that shrink as health goes. */
function Moons() {
  const health = useBoard((s) => s.moons)
  const refs = useRef<(THREE.Group | null)[]>([])
  useFrame((_, dt) => {
    refs.current.forEach((g, i) => {
      if (!g) return
      const goal = Math.max(0.001, Math.min(1, health - i)) * 0.62
      g.scale.setScalar(g.scale.x + (goal - g.scale.x) * Math.min(1, dt * 8))
      g.position.y = 3.95 - Math.abs(i - 2) * 0.16 + Math.sin(uniforms.uTime.value * 1.4 + i) * 0.05
    })
  })
  return [0, 1, 2, 3, 4].map((i) => (
    <group key={i} ref={(g) => void (refs.current[i] = g)} position={[(i - 2) * 0.76, 3.9, 0.2]}>
      <Shape geo={ball} color="#fff1c9" tone={1} glow />
    </group>
  ))
}

function Skyline() {
  const towers: [number, number, number, number, string][] = [
    [-0.95, 0.1, 1, 1.9, '#5b5fa8'],
    [0.15, -0.3, 1.1, 3, '#3f4484'],
    [1.2, 0.2, 0.9, 1.35, '#7a7cc2'],
  ]
  return (
    <group rotation={[0, -0.35, 0]}>
      {towers.map(([x, z, w, h, color]) => (
        <group key={x} position={[x, 0, z]}>
          <Shape geo={box} color={color} tone={0.7} scale={[w, h, w]} position={[0, h / 2, 0]} />
          {Array.from({ length: Math.floor(h / 0.5) }, (_, i) =>
            [-0.22, 0.22].map((wx) => (
              <Shape key={`${i}${wx}`} geo={box} color="#ffe08a" tone={(i + (wx > 0 ? 1 : 0)) % 3 ? 1 : 0.1} glow ink={0} scale={[0.2, 0.22, 0.04]} position={[wx * w, 0.35 + i * 0.5, w / 2 + 0.01]} />
            )),
          )}
        </group>
      ))}
      <Moons />
    </group>
  )
}

function Pipes() {
  const bird = useRef<THREE.Group>(null)
  useFrame(() => {
    const t = uniforms.uTime.value
    if (!bird.current) return
    // Gravity between flaps, not a sine wave.
    const p = (t * 1.5) % 1
    bird.current.position.y = 2.15 + 0.75 * (p * 1.6 - p * p * 1.6)
    bird.current.rotation.z = 0.35 - p * 0.75
  })
  const pipe = (y: number, h: number, rim: number) => (
    <>
      <Shape geo={pole} color="#4bb35a" tone={0.8} scale={[0.85, h, 0.85]} position={[0, y, 0]} />
      <Shape geo={pole} color="#5fcf6c" tone={0.95} scale={[1.08, 0.32, 1.08]} position={[0, rim, 0]} />
    </>
  )
  return (
    <group rotation={[0, -0.3, 0]}>
      <group position={[-0.9, 0, 0]}>{pipe(0.6, 1.2, 1.25)}</group>
      <group position={[1, 0, 0]}>{pipe(1.05, 2.1, 2.1)}</group>
      <group ref={bird} position={[0.02, 2.3, 0]}>
        <Shape geo={ball} color="#ffd23f" tone={0.95} scale={[0.72, 0.6, 0.6]} />
        <Shape geo={cone} color="#ff6a3d" tone={0.6} scale={[0.22, 0.3, 0.22]} position={[0.42, -0.04, 0]} rotation={[0, 0, -Math.PI / 2]} />
        <Shape geo={ball} color="#ffffff" tone={1} ink={0.015} scale={0.2} position={[0.2, 0.13, 0.2]} />
        <Shape geo={ball} color="#16121f" tone={0} ink={0} scale={0.09} position={[0.28, 0.13, 0.28]} />
        <Shape geo={ball} color="#fff0b8" tone={1} ink={0.02} scale={[0.34, 0.16, 0.12]} position={[-0.12, 0, 0.3]} rotation={[0, 0, 0.4]} />
      </group>
    </group>
  )
}

function Sword() {
  return (
    <group rotation={[0, 0.4, 0]}>
      <Shape geo={boulder} color="#9d8a9a" tone={0.85} scale={[1.2, 0.8, 1]} position={[0, 0.35, 0]} />
      <group position={[0, 1.95, 0]} rotation={[0, 0, 0.12]}>
        <Shape geo={box} color="#dff3f5" tone={1} scale={[0.26, 1.9, 0.07]} position={[0, -0.1, 0]} />
        <Shape geo={box} color="#ffc93c" tone={0.7} scale={[0.95, 0.14, 0.2]} position={[0, 0.88, 0]} />
        <Shape geo={pole} color="#c8443a" tone={0.3} scale={[0.13, 0.5, 0.13]} position={[0, 1.18, 0]} />
        <Shape geo={ball} color="#ffc93c" tone={0.7} scale={0.24} position={[0, 1.48, 0]} />
      </group>
    </group>
  )
}

function Tiles() {
  // Mirrors the board on the card. Before a game starts it shows a finished one.
  const cells = useBoard((s) => s.cells)
  const marks = cells.some(Boolean) ? cells.map((c) => c?.toLowerCase() ?? '') : ['x', 'o', 'x', '', 'x', 'o', 'o', '', 'x']
  return (
    <group rotation={[0, 0.2, 0]}>
      {marks.map((m, i) => {
        const x = ((i % 3) - 1) * 0.98
        const z = (Math.floor(i / 3) - 1) * 0.98
        return (
          <group key={i} position={[x, 0.12, z]}>
            <Shape geo={box} color="#fff4e2" tone={1} scale={[0.88, 0.3, 0.88]} ink={0.025} />
            {m === 'o' && <Shape geo={ring} color="#0f8b8d" tone={0.3} ink={0.015} scale={0.5} position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} />}
            {m === 'x' &&
              [0.785, -0.785].map((r) => (
                <Shape key={r} geo={box} color="#ff4b3e" tone={0.1} ink={0.015} scale={[0.68, 0.08, 0.14]} position={[0, 0.19, 0]} rotation={[0, r, 0]} />
              ))}
          </group>
        )
      })}
    </group>
  )
}

function Camp() {
  const fire = useRef<THREE.Group>(null)
  useFrame(() => {
    const t = uniforms.uTime.value
    fire.current?.scale.set(1 + 0.08 * Math.sin(t * 11), 1 + 0.16 * Math.sin(t * 9 + 1), 1)
  })
  return (
    <group>
      <Shape geo={tent} color="#ff8a4c" tone={0.8} scale={[1.15, 1.15, 1.15]} position={[-1.1, 0.75, -0.6]} rotation={[0, 0.6, 0]} />
      <group position={[0.8, 0, 0.5]}>
        {[0, 1.05, 2.1].map((r) => (
          <Shape key={r} geo={pole} color="#7a4f45" tone={0.4} scale={[0.15, 1.05, 0.15]} position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, r]} />
        ))}
        <group ref={fire}>
          <Shape geo={cone} color="#ff4b3e" tone={0.75} glow scale={[0.6, 1, 0.6]} position={[0, 0.65, 0]} />
          <Shape geo={cone} color="#ffd23f" tone={1} glow ink={0} scale={[0.34, 0.62, 0.34]} position={[0, 0.5, 0.18]} />
        </group>
      </group>
      <Shape geo={pole} color="#8a5b4e" tone={0.5} scale={[0.36, 1.3, 0.36]} position={[1.2, 0.18, 1.7]} rotation={[0, 0.4, Math.PI / 2]} />
    </group>
  )
}

function Gate() {
  const stone = '#c9b3b5'
  return (
    <group rotation={[0, 0.7, 0]}>
      {[-1.1, 1.1].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Shape geo={box} color={stone} tone={0.95} scale={[0.75, 2.6, 0.75]} position={[0, 1.3, 0]} />
          <Shape geo={box} color="#a48f97" tone={0.75} scale={[0.95, 0.3, 0.95]} position={[0, 0.12, 0]} />
        </group>
      ))}
      <Shape geo={box} color={stone} tone={0.95} scale={[3.4, 0.6, 0.9]} position={[0, 2.85, 0]} />
      <Shape geo={box} color="#a48f97" tone={0.75} scale={[2.4, 0.35, 0.8]} position={[0, 3.3, 0]} />
      <Shape geo={ball} color="#1fb5b0" tone={0.4} glow scale={0.5} position={[0, 3.72, 0]} />
    </group>
  )
}

const models: Record<LandmarkId, () => React.JSX.Element> = {
  bell: Bell,
  skyline: Skyline,
  pipes: Pipes,
  sword: Sword,
  tiles: Tiles,
  camp: Camp,
  gate: Gate,
}

/** A bobbing marker over places the player has not found yet. */
function Marker({ id, height }: { id: LandmarkId; height: number }) {
  const ref = useRef<THREE.Group>(null)
  const open = useIsland((s) => s.playing && !s.found.includes(id))
  useFrame(() => {
    if (!ref.current) return
    ref.current.position.y = height + Math.sin(uniforms.uTime.value * 2.4) * 0.16
    ref.current.rotation.y = uniforms.uTime.value * 1.6
  })
  return (
    <group ref={ref} visible={open} position={[0, height, 0]}>
      <Shape geo={cone} color="#ff4b3e" tone={0} glow ink={0.02} scale={[0.5, 0.7, 0.5]} rotation={[Math.PI, 0, 0]} />
    </group>
  )
}

export function Landmarks() {
  return landmarks.map((l) => {
    const Model = models[l.id]
    return (
      <group key={l.id} position={[l.x, heightAt(l.x, l.z), l.z]}>
        <Model />
        <Marker id={l.id} height={l.id === 'tiles' || l.id === 'camp' ? 2.6 : 4.8} />
      </group>
    )
  })
}
