import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useBoard } from '../board'
import { hatch, type Palette } from '../creature'
import { CREATURE_AT } from './shots'
import { heightAt } from './terrain'
import { Shape } from './Toon'
import { uniforms } from './world'

const ball = new THREE.SphereGeometry(1, 26, 18)
const cone = new THREE.ConeGeometry(1, 2, 12)
const pole = new THREE.CylinderGeometry(1, 1, 2, 12)
const rock = new THREE.DodecahedronGeometry(1.06, 0)
const ghost = new THREE.LatheGeometry(
  [[0, -1], [0.95, -1], [1, -0.4], [0.98, 0.1], [0.82, 0.6], [0.5, 0.9], [0, 1.02]].map(([x, y]) => new THREE.Vector2(x, y)),
  26,
)
const plate = new THREE.ConeGeometry(1, 2, 4)
const plinth = new THREE.CylinderGeometry(1, 1.12, 1, 28)

const INK = '#16121f'
const CREAM = '#fff4e2'

/** Half width, half height and half depth of each body. */
const bodies: Record<string, [number, number, number]> = {
  round: [0.86, 0.8, 0.8],
  pear: [0.8, 0.95, 0.78],
  boulder: [0.9, 0.78, 0.8],
  ghost: [0.74, 1, 0.72],
  lurker: [1.12, 0.62, 0.92],
}

function Parts({ parts, c }: { parts: Record<string, string>; c: Palette }) {
  const [w, h, d] = bodies[parts.body]
  const legs = parts.limbs === 'stilts' ? 1.15 : parts.limbs === 'spider legs' ? 0.8 : 0.42
  const y = legs + h * 0.92
  /** Depth of the body's skin at a point on its face. */
  const skin = (px: number, py: number) => d * Math.sqrt(Math.max(0.05, 1 - (px / w) ** 2 - (py / h) ** 2))
  const both = [-1, 1]
  const eyeY = h * 0.22
  const mouthY = -h * 0.3

  return (
    <>
      <group position={[0, y, 0]}>
        {parts.body === 'pear' ? (
          <>
            <Shape geo={ball} color={c.skin} scale={[w, h * 0.72, d]} position={[0, -h * 0.28, 0]} />
            <Shape geo={ball} color={c.skin} scale={[w * 0.76, h * 0.7, d * 0.86]} position={[0, h * 0.3, 0.06]} />
          </>
        ) : (
          <Shape geo={parts.body === 'boulder' ? rock : parts.body === 'ghost' ? ghost : ball} color={c.skin} scale={[w, h, d]} />
        )}

        {parts.back === 'spine plates' &&
          [-0.9, -0.3, 0.3].map((a, i) => (
            <Shape key={a} geo={plate} color={c.pop} ink={0.025} scale={[0.09, 0.3 - i * 0.03, 0.22]} position={[0, h * Math.cos(a) * 1.08, -d * 0.25 + d * Math.sin(a) * 0.8]} rotation={[a * 0.9, 0, 0]} />
          ))}
        {parts.back === 'moth wings' &&
          both.map((s) => (
            <group key={s} position={[s * w * 0.4, h * 0.25, -d * 0.7]} rotation={[0, s * 0.5, s * -0.45]}>
              <Shape geo={ball} color={c.pop} ink={0.03} scale={[0.72, 0.5, 0.05]} position={[s * 0.72, 0.28, 0]} />
              <Shape geo={ball} color={c.pop} ink={0.03} scale={[0.46, 0.36, 0.05]} position={[s * 0.5, -0.3, 0.02]} />
              <Shape geo={ball} color={c.deep} ink={0} scale={[0.17, 0.17, 0.07]} position={[s * 0.88, 0.32, 0.02]} />
            </group>
          ))}
        {parts.back === 'long tail' &&
          [0, 1, 2, 3, 4].map((i) => (
            <Shape key={i} geo={ball} color={i % 2 ? c.pop : c.skin} ink={0.025} scale={0.27 - i * 0.035} position={[w * 0.35 + i * 0.27, -h * 0.35 + i * i * 0.065, -d * 0.75 - i * 0.12]} />
          ))}

        {parts.ears === 'bat ears' &&
          both.map((s) => (
            <group key={s} position={[s * w * 0.48, h * 0.74, 0]} rotation={[0, 0, s * -0.38]}>
              <Shape geo={cone} color={c.skin} ink={0.03} scale={[0.27, 0.55, 0.12]} position={[0, 0.42, 0]} />
              <Shape geo={cone} color={c.pop} ink={0} scale={[0.17, 0.4, 0.08]} position={[0, 0.36, 0.07]} />
            </group>
          ))}
        {parts.ears === 'horns' &&
          both.map((s) => (
            <group key={s} position={[s * w * 0.62, h * 0.68, 0]} rotation={[0, 0, s * -0.85]}>
              <Shape geo={pole} color={CREAM} ink={0.025} scale={[0.13, 0.16, 0.13]} position={[0, 0.1, 0]} />
              <Shape geo={cone} color={CREAM} ink={0.025} scale={[0.13, 0.27, 0.13]} position={[s * -0.07, 0.46, 0]} rotation={[0, 0, s * 0.5]} />
            </group>
          ))}
        {parts.ears === 'antennae' &&
          both.map((s) => (
            <group key={s} position={[s * w * 0.35, h * 0.85, 0]} rotation={[0, 0, s * -0.35]}>
              <Shape geo={pole} color={INK} tone={0} ink={0} scale={[0.035, 0.36, 0.035]} position={[0, 0.3, 0]} />
              <Shape geo={ball} color={c.pop} ink={0.025} scale={0.14} position={[0, 0.72, 0]} />
            </group>
          ))}

        {parts.eyes === 'eyeless' &&
          both.map((s) => (
            <Shape key={s} geo={ball} color={c.deep} tone={0.1} ink={0} scale={[0.17, 0.035, 0.05]} position={[s * w * 0.36, eyeY, skin(w * 0.36, eyeY)]} rotation={[0, s * 0.4, s * -0.15]} />
          ))}
        {parts.eyes === 'cyclops eye' && (
          <group position={[0, eyeY, skin(0, eyeY)]}>
            <Shape geo={ball} color="#ffffff" ink={0.025} scale={[0.3, 0.3, 0.16]} />
            <Shape geo={ball} color={c.pop} ink={0} scale={[0.16, 0.16, 0.08]} position={[0, 0, 0.11]} />
            <Shape geo={ball} color={INK} tone={0} ink={0} scale={[0.09, 0.11, 0.05]} position={[0, 0, 0.16]} />
          </group>
        )}
        {parts.eyes === 'wide eyes' &&
          both.map((s) => (
            <group key={s} position={[s * w * 0.36, eyeY, skin(w * 0.36, eyeY)]} rotation={[0, s * 0.3, 0]}>
              <Shape geo={ball} color="#ffffff" ink={0.025} scale={[0.2, 0.26, 0.1]} />
              <Shape geo={ball} color={INK} tone={0} ink={0} scale={[0.11, 0.17, 0.06]} position={[0, -0.02, 0.065]} />
              <Shape geo={ball} color="#ffffff" tone={1} glow ink={0} scale={0.045} position={[0.04, 0.07, 0.12]} />
            </group>
          ))}
        {parts.eyes === 'four beads' &&
          [-0.48, -0.17, 0.17, 0.48].map((x) => (
            <Shape key={x} geo={ball} color={INK} tone={0} ink={0} scale={Math.abs(x) > 0.3 ? 0.11 : 0.075} position={[x * w, eyeY + (Math.abs(x) > 0.3 ? 0 : 0.12), skin(x * w, eyeY)]} />
          ))}

        {(parts.mouth === 'grin' || parts.mouth === 'fangs') && (
          <group position={[0, mouthY, skin(0, mouthY)]}>
            <Shape geo={ball} color={parts.mouth === 'grin' ? '#ffffff' : INK} tone={parts.mouth === 'grin' ? 1 : 0} ink={0.02} scale={[0.32, 0.11, 0.07]} />
            {parts.mouth === 'fangs' &&
              [-0.16, 0.16].map((x) => <Shape key={x} geo={cone} color="#ffffff" ink={0.015} scale={[0.06, 0.1, 0.05]} position={[x, -0.06, 0.06]} rotation={[Math.PI, 0, 0]} />)}
          </group>
        )}
        {parts.mouth === 'snout' && (
          <group position={[0, mouthY, skin(0, mouthY)]}>
            <Shape geo={ball} color={c.pop} ink={0.025} scale={[0.3, 0.21, 0.22]} />
            {[-0.1, 0.1].map((x) => <Shape key={x} geo={ball} color={INK} tone={0} ink={0} scale={[0.045, 0.07, 0.04]} position={[x, 0, 0.21]} />)}
          </group>
        )}
        {parts.mouth === 'howling mouth' && (
          <group position={[0, mouthY, skin(0, mouthY)]}>
            <Shape geo={ball} color={INK} tone={0} ink={0} scale={[0.2, 0.26, 0.08]} />
            <Shape geo={ball} color={c.pop} ink={0} scale={[0.13, 0.09, 0.05]} position={[0, -0.13, 0.06]} />
          </group>
        )}

        {parts.limbs === 'digger claws' &&
          both.map((s) => (
            <group key={s} position={[s * (w + 0.12), -h * 0.15, 0.25]} rotation={[-0.5, 0, s * 0.4]}>
              <Shape geo={ball} color={c.pop} ink={0.025} scale={[0.24, 0.3, 0.2]} />
              {[-0.13, 0, 0.13].map((x) => <Shape key={x} geo={cone} color={CREAM} ink={0.015} scale={[0.06, 0.13, 0.06]} position={[x, -0.36, 0.05]} rotation={[Math.PI, 0, 0]} />)}
            </group>
          ))}
      </group>

      {(parts.limbs === 'stumps' || parts.limbs === 'digger claws') &&
        both.map((s) => <Shape key={s} geo={pole} color={c.deep} ink={0.025} scale={[0.2, 0.28, 0.22]} position={[s * w * 0.45, 0.28, 0.05]} />)}
      {parts.limbs === 'stilts' &&
        both.map((s) => (
          <group key={s} position={[s * w * 0.4, 0, 0]}>
            <Shape geo={pole} color={c.deep} ink={0.02} scale={[0.07, 0.62, 0.07]} position={[0, 0.65, 0]} />
            <Shape geo={ball} color={c.pop} ink={0.025} scale={[0.18, 0.1, 0.26]} position={[0, 0.08, 0.08]} />
          </group>
        ))}
      {parts.limbs === 'spider legs' &&
        both.flatMap((s) =>
          [-0.4, 0, 0.4].map((z) => (
            <group key={`${s}${z}`} position={[s * w * 0.7, legs * 0.95, z * d]} rotation={[0, s * -z * 1.1, 0]}>
              <Shape geo={pole} color={c.deep} ink={0.02} scale={[0.065, 0.36, 0.065]} position={[s * 0.26, 0.16, 0]} rotation={[0, 0, s * -1]} />
              <Shape geo={pole} color={c.deep} ink={0.02} scale={[0.05, 0.6, 0.05]} position={[s * 0.67, -0.2, 0]} rotation={[0, 0, s * 0.28]} />
            </group>
          )),
        )}
    </>
  )
}

/** The generated creature on its plinth, turning slowly so you can see it is solid. */
export function Creature() {
  const seed = useBoard((s) => s.seed)
  const { parts, palette } = useMemo(() => hatch(seed), [seed])
  const root = useRef<THREE.Group>(null)
  const born = useRef(-10)
  const last = useRef(seed)

  useFrame(() => {
    const t = uniforms.uTime.value
    if (last.current !== seed) {
      last.current = seed
      born.current = t
    }
    const age = t - born.current
    // Springs up out of the plinth.
    const pop = age < 1.2 ? 1 - Math.exp(-age * 7) * Math.cos(age * 15) : 1
    const breath = Math.sin(t * 2.2) * 0.018
    root.current!.scale.set(2 - pop + breath, Math.max(0.05, pop) - breath, 2 - pop + breath)
    root.current!.rotation.y = 0.25 + Math.sin(t * 0.6) * 0.75
  })

  const [x, z] = CREATURE_AT
  const y = heightAt(x, z)
  return (
    <group position={[x, y, z]}>
      <Shape geo={plinth} color="#c9b3b5" tone={0.95} scale={[1.45, 0.7, 1.45]} />
      <group ref={root} position={[0, 0.35, 0]}>
        <Parts parts={parts} c={palette} />
      </group>
    </group>
  )
}
