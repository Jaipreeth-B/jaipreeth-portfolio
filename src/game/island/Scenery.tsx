import { useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Field } from './Toon'
import { seaMaterial, skyMaterial, toonMaterial } from './materials'
import { blossoms, buildHeightTexture, buildTerrain, pines, rocks, tufts, type Scatter } from './terrain'

const pick = (colors: string[]) => (s: Scatter) => colors[Math.floor(s.tint * colors.length)]
const pineColor = pick(['#1f7a6d', '#2b8f74', '#17635f', '#3aa17a'])
const blossomColor = pick(['#ff8fa3', '#ff7a8a', '#ffb3b0', '#ff9d7a'])
const trunkColor = () => '#6b4a4a'
const rockColor = pick(['#a58c96', '#8f7886', '#b79fa3'])
const grassColor = pick(['#7fc75f', '#4fa35c', '#a6d86a'])

const moved = (g: THREE.BufferGeometry, x: number, y: number, z: number) => g.translate(x, y, z)

export function Scenery() {
  const g = useMemo(() => {
    const pine = mergeGeometries([
      moved(new THREE.ConeGeometry(0.85, 1.3, 9), 0, 1.15, 0),
      moved(new THREE.ConeGeometry(0.68, 1.15, 9), 0, 1.85, 0),
      moved(new THREE.ConeGeometry(0.46, 1.0, 9), 0, 2.5, 0),
    ])!
    const puff = mergeGeometries([
      moved(new THREE.SphereGeometry(0.78, 14, 10), 0, 1.75, 0),
      moved(new THREE.SphereGeometry(0.56, 14, 10), 0.62, 1.5, 0.15),
      moved(new THREE.SphereGeometry(0.6, 14, 10), -0.55, 1.52, -0.18),
      moved(new THREE.SphereGeometry(0.5, 14, 10), 0.08, 1.45, 0.58),
      moved(new THREE.SphereGeometry(0.46, 14, 10), 0.12, 2.25, -0.1),
    ])!
    const blade = new THREE.BufferGeometry()
    const verts: number[] = []
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2
      const cx = Math.cos(a) * 0.07
      const cz = Math.sin(a) * 0.07
      verts.push(cx - 0.035, 0, cz, cx + 0.035, 0, cz, cx * 2.6, 0.32, cz * 2.6)
    }
    blade.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3))
    blade.setAttribute('normal', new THREE.Float32BufferAttribute(verts.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
    const tuft = blade.clone()
    // Both faces, so blades do not vanish from behind.
    tuft.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8, 2, 1, 0, 5, 4, 3, 8, 7, 6])
    return {
      terrain: buildTerrain(),
      terrainMaterial: toonMaterial({ terrain: true }),
      sea: seaMaterial(buildHeightTexture()),
      sky: skyMaterial(),
      skyGeo: new THREE.SphereGeometry(300, 48, 32),
      seaGeo: new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2),
      pine,
      puff,
      trunk: moved(new THREE.CylinderGeometry(0.1, 0.17, 1.3, 7), 0, 0.5, 0),
      rock: new THREE.IcosahedronGeometry(0.5, 0),
      tuft,
    }
  }, [])

  return (
    <>
      <mesh geometry={g.skyGeo} material={g.sky} frustumCulled={false} renderOrder={-10} />
      <mesh geometry={g.seaGeo} material={g.sea} />
      <mesh geometry={g.terrain} material={g.terrainMaterial} />
      <Field geo={g.pine} items={pines} color={pineColor} tone={0.66} wind={0.012} />
      <Field geo={g.trunk} items={pines} color={trunkColor} tone={0.5} ink={0.03} />
      <Field geo={g.puff} items={blossoms} color={blossomColor} tone={0.97} wind={0.02} />
      <Field geo={g.trunk} items={blossoms} color={trunkColor} tone={0.5} ink={0.03} />
      <Field geo={g.rock} items={rocks} color={rockColor} tone={0.92} lift={0.12} squash={0.75} />
      <Field geo={g.tuft} items={tufts} color={grassColor} tone={0.2} ink={0} wind={0.18} />
    </>
  )
}
