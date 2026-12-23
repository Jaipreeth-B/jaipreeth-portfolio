import * as THREE from 'three'
import { create } from 'zustand'
import { landmarks, type LandmarkId } from '../../data/games'
import { heightAt } from './terrain'
import { sound } from './sound'
import { HERO_AT } from './shots'

export type CreatureState = 'patrol' | 'investigate' | 'search' | 'chase' | 'retreat'

interface UI {
  playing: boolean
  found: LandmarkId[]
  /** Landmark whose card is open. */
  card: LandmarkId | null
  health: number
  creature: CreatureState
  noise: number
  storm: boolean
  hit: number
  setPlaying: (playing: boolean) => void
  closeCard: () => void
}

export const MAX_HEALTH = 5

export const useIsland = create<UI>((set) => ({
  playing: false,
  found: [],
  card: null,
  health: MAX_HEALTH,
  creature: 'patrol',
  noise: 0,
  storm: false,
  hit: 0,
  setPlaying: (playing) => {
    if (playing) resetPlayer()
    set({ playing, card: null, noise: 0, storm: false })
  },
  closeCard: () => set({ card: null }),
}))

const PULSES = 6

/** Uniforms shared by every material on the island. */
export const uniforms = {
  uTime: { value: 0 },
  /** x, z, start time, reach */
  uPulses: { value: Array.from({ length: PULSES }, () => new THREE.Vector4(0, 0, -100, 0)) },
  /** x, z, radius: ground that stays in colour once a landmark is found */
  uZones: { value: landmarks.map((l) => new THREE.Vector3(l.x, l.z, 0)) },
  uPlayer: { value: new THREE.Vector3(1, 0, 13) },
  uFull: { value: 0 },
  uSky: { value: 0 },
  uFlash: { value: 0 },
  uDpr: { value: 1 },
  /** x, z, radius: colour that follows the page as it scrolls */
  uFocus: { value: [new THREE.Vector3(), new THREE.Vector3()] },
  uCut: { value: new THREE.Vector4() },
  uRes: { value: new THREE.Vector2(1, 1) },
}

export const START = { x: HERO_AT[0], z: HERO_AT[1] }

/** Per-frame state. Kept out of React on purpose. */
export const world = {
  player: { x: START.x, z: START.z, y: heightAt(START.x, START.z), angle: Math.PI, speed: 0, step: 0, knock: 0, kx: 0, kz: 0 },
  target: null as { x: number; z: number } | null,
  keys: new Set<string>(),
  yaw: 0,
  creature: { x: -1, z: -3, y: 0, angle: 0, state: 'patrol' as CreatureState, timer: 0, tx: 0, tz: 0 },
  freeze: 0,
  stormAt: 30,
  stormUntil: 0,
  nextPulse: 0,
  lastEcho: -10,
}

export function resetPlayer() {
  // Start draining the opening pulse, so play begins on the manga page.
  for (const p of uniforms.uPulses.value) if (p.w > 20) p.z = Math.min(p.z, uniforms.uTime.value - 5.5)
  Object.assign(world.player, { x: START.x, z: START.z, angle: Math.PI, speed: 0, knock: 0 })
  Object.assign(world.creature, { x: -1, z: -3, state: 'patrol', timer: 0 })
  world.target = null
  world.yaw = 0
  world.stormAt = uniforms.uTime.value + 30
  world.stormUntil = 0
  useIsland.setState({ health: MAX_HEALTH, creature: 'patrol' })
}

export function emitPulse(x: number, z: number, reach: number) {
  const list = uniforms.uPulses.value
  let slot = list[0]
  for (const p of list) if (p.z < slot.z) slot = p
  slot.set(x, z, uniforms.uTime.value, reach)
}

/** Distance falloff, then ground in the way, then the listener's own hearing. */
export function creatureHears(x: number, z: number, loudness: number) {
  const c = world.creature
  const d = Math.hypot(c.x - x, c.z - z)
  const reach = loudness * 2.2 * (isStorm() ? 0.05 : 1)
  if (d > reach) return false
  const from = heightAt(x, z) + 0.8
  const to = heightAt(c.x, c.z) + 0.8
  let blocked = false
  for (let i = 1; i < 8; i++) {
    const t = i / 8
    if (heightAt(x + (c.x - x) * t, z + (c.z - z) * t) > from + (to - from) * t + 0.3) blocked = true
  }
  return d < reach * (blocked ? 0.5 : 1)
}

export const isStorm = () => uniforms.uTime.value < world.stormUntil

export function makeNoise(x: number, z: number, loudness: number) {
  useIsland.setState({ noise: Math.min(1, (loudness * (isStorm() ? 0.05 : 1)) / 8) })
  const c = world.creature
  if (c.state === 'retreat' || !creatureHears(x, z, loudness)) return
  c.tx = x
  c.tz = z
  c.timer = 0
  if (c.state !== 'chase') c.state = 'investigate'
}

export function echo() {
  const { player } = world
  const now = uniforms.uTime.value
  if (now - world.lastEcho < 0.7) return
  world.lastEcho = now
  emitPulse(player.x, player.z, 13)
  makeNoise(player.x, player.z, 8)
  sound.echo()

  const ui = useIsland.getState()
  const near = landmarks.find((l) => Math.hypot(l.x - player.x, l.z - player.z) < 4.6)
  if (!near) return
  const isNew = !ui.found.includes(near.id)
  if (isNew) sound.found()
  useIsland.setState({ card: near.id, found: isNew ? [...ui.found, near.id] : ui.found })
}
