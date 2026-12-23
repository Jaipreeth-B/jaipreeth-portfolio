import * as THREE from 'three'
import { landmarks } from '../../data/games'

/** Small seeded generator, so the island is the same for every visitor. */
export function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function noise(x: number, y: number) {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const xf = x - xi
  const yf = y - yi
  const u = xf * xf * (3 - 2 * xf)
  const v = yf * yf * (3 - 2 * yf)
  const a = hash(xi, yi) + (hash(xi + 1, yi) - hash(xi, yi)) * u
  const b = hash(xi, yi + 1) + (hash(xi + 1, yi + 1) - hash(xi, yi + 1)) * u
  return a + (b - a) * v
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

const RADIUS = 20

function rawHeight(x: number, z: number) {
  const angle = Math.atan2(z, x)
  const coast = RADIUS * (1 + 0.09 * Math.sin(angle * 3 + 0.6) + 0.06 * Math.sin(angle * 5 + 2) + 0.03 * Math.sin(angle * 11))
  const d = Math.hypot(x, z) / coast
  let h = -1.8 + 3.1 * smooth(1.12, 0.72, d)
  const gauss = (cx: number, cz: number, s: number) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (2 * s * s))
  h += 5.2 * gauss(-5, -9, 4.4) + 1.6 * gauss(8, -8, 3.6) + 1.1 * gauss(-13, -2, 3.2)
  h += (noise(x * 0.28 + 9, z * 0.28) - 0.5) * 1.1 * smooth(1.05, 0.7, d)
  return h
}

const pads = landmarks.map((l) => ({ ...l, h: Math.max(1, rawHeight(l.x, l.z)) }))

/** Ground height at a point. Landmarks sit on flattened pads. Sea level is 0. */
export function heightAt(x: number, z: number) {
  let h = rawHeight(x, z)
  for (const p of pads) {
    const d = Math.hypot(x - p.x, z - p.z)
    if (d < 4) h = h + (p.h - h) * smooth(4, 1.9, d)
  }
  return h
}

export type Surface = 'sand' | 'grass' | 'rock'

/** How far a footstep carries on each surface. */
export const surfaceGain: Record<Surface, number> = { sand: 0.6, grass: 1, rock: 1.5 }

export function surfaceAt(x: number, z: number): Surface {
  const h = heightAt(x, z)
  if (h < 0.75) return 'sand'
  const slope = Math.hypot(heightAt(x + 0.3, z) - h, heightAt(x, z + 0.3) - h) / 0.3
  return slope > 0.85 || h > 5 ? 'rock' : 'grass'
}

export const WORLD = 60

export interface Scatter {
  x: number
  z: number
  y: number
  scale: number
  turn: number
  tint: number
}

function scatter(seed: number, count: number, ok: (x: number, z: number, h: number) => boolean, spacing: number) {
  const rnd = mulberry32(seed)
  const out: Scatter[] = []
  for (let tries = 0; out.length < count && tries < count * 60; tries++) {
    const x = (rnd() * 2 - 1) * 21
    const z = (rnd() * 2 - 1) * 21
    const y = heightAt(x, z)
    if (!ok(x, z, y)) continue
    if (spacing && out.some((o) => Math.hypot(o.x - x, o.z - z) < spacing)) continue
    out.push({ x, z, y, scale: 0.75 + rnd() * 0.6, turn: rnd() * Math.PI * 2, tint: rnd() })
  }
  return out
}

const clearOfPads = (x: number, z: number, r: number) => pads.every((p) => Math.hypot(p.x - x, p.z - z) > r)
/** Open ground on the south side, where the player lands. */
const clearOfBeach = (x: number, z: number) => Math.hypot(x - 1, z - 13) > 3.6

export const pines = scatter(11, 38, (x, z, h) => h > 1.3 && clearOfPads(x, z, 3) && clearOfBeach(x, z) && z < 7, 1.5)
export const blossoms = scatter(
  29,
  22,
  (x, z, h) => h > 0.95 && h < 4 && clearOfPads(x, z, 3.2) && clearOfBeach(x, z) && pines.every((p) => Math.hypot(p.x - x, p.z - z) > 1.7),
  2.2,
)
export const rocks = scatter(53, 34, (x, z, h) => h > -0.5 && h < 1.4 && clearOfPads(x, z, 2.6) && clearOfBeach(x, z), 1.1)
export const tufts = scatter(97, 1500, (x, z, h) => h > 0.85 && h < 4.6 && clearOfPads(x, z, 1.5), 0)

export const solids = [
  ...pines.map((p) => ({ x: p.x, z: p.z, r: 0.35 })),
  ...blossoms.map((p) => ({ x: p.x, z: p.z, r: 0.35 })),
]

/** Light comes from the upper left, so shadows fall to the lower right. */
export const LIGHT = new THREE.Vector3(-0.62, 0.68, 0.38).normalize()

export function buildTerrain() {
  const seg = 190
  const geo = new THREE.PlaneGeometry(WORLD, WORLD, seg, seg)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position as THREE.BufferAttribute
  const shade = new Float32Array(pos.count)
  const casters = [
    ...pines.map((t) => ({ x: t.x, z: t.z, r: 0.8 * t.scale })),
    ...blossoms.map((t) => ({ x: t.x, z: t.z, r: 1.05 * t.scale })),
  ]
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    pos.setY(i, heightAt(x, z))
    let s = 0
    for (const c of casters) {
      const dx = x - (c.x + 0.55)
      const dz = z - (c.z - 0.3)
      s = Math.max(s, 1 - Math.hypot(dx, dz) / (c.r * 1.25))
    }
    shade[i] = Math.max(0, s)
  }
  geo.setAttribute('aShade', new THREE.BufferAttribute(shade, 1))
  geo.computeVertexNormals()
  return geo
}

/** Heights as a texture, so the sea shader can find the shoreline. */
export function buildHeightTexture() {
  const n = 160
  const data = new Uint16Array(n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      data[j * n + i] = THREE.DataUtils.toHalfFloat(
        heightAt(((i + 0.5) / n - 0.5) * WORLD, ((j + 0.5) / n - 0.5) * WORLD),
      )
  const tex = new THREE.DataTexture(data, n, n, THREE.RedFormat, THREE.HalfFloatType)
  tex.minFilter = tex.magFilter = THREE.LinearFilter
  tex.needsUpdate = true
  return tex
}
