import { mulberry32 } from '../game/island/terrain'

/** One dot for each request in the CalenAI load test. */
export const COUNT = 20000

/**
 * Each formation is COUNT vec4s: a position, and w = motion + colour.
 * The whole part of w picks a motion in the vertex shader, the fraction is how
 * much accent colour the dot takes.
 */
export const STILL = 0
export const FALL = 1
export const BEAT = 2
export const FIELD = 3

const W = (motion: number, accent: number) => motion + Math.min(0.99, Math.max(0, accent) * 0.99)

type Put = (i: number, x: number, y: number, z: number, w: number) => void

function make(build: (put: Put, rnd: () => number) => void, seed: number) {
  const data = new Float32Array(COUNT * 4)
  build((i, x, y, z, w) => data.set([x, y, z, w], i * 4), mulberry32(seed))
  return data
}

/** A field of 200 by 100, in the order the requests were sent. */
export const field = () =>
  make((put) => {
    for (let i = 0; i < COUNT; i++) {
      const col = Math.floor(i / 100)
      const row = i % 100
      put(i, (col / 199 - 0.5) * 15, 0, (row / 99 - 0.5) * 9, W(FIELD, 0))
    }
  }, 1)

/** Five weeks of seven days. 30 of the 35 are filled in one go. */
export const calendar = () =>
  make((put, rnd) => {
    const per = COUNT / 35
    for (let i = 0; i < COUNT; i++) {
      const day = Math.floor(i / per)
      const col = day % 7
      const row = Math.floor(day / 7)
      const booked = day >= 2 && day < 32
      const depth = booked ? 0.34 : 0.05
      put(i, (col - 3) * 0.98 + (rnd() - 0.5) * 0.8, (2 - row) * 0.98 + (rnd() - 0.5) * 0.8, (rnd() - 0.5) * depth, W(STILL, booked ? 1 : 0.02))
    }
  }, 2)

/** An hourglass: queued, rate limited, sent. */
export const hourglass = () =>
  make((put, rnd) => {
    const radius = (y: number) => 0.1 + 1.75 * Math.pow(Math.abs(y) / 2.5, 0.85)
    for (let i = 0; i < COUNT; i++) {
      const u = rnd()
      const a = rnd() * Math.PI * 2
      if (u < 0.17) {
        // Glass, with rims
        const y = u < 0.03 ? (rnd() < 0.5 ? 2.5 : -2.5) : (rnd() * 2 - 1) * 2.5
        const r = radius(y) + 0.06
        put(i, Math.cos(a) * r, y, Math.sin(a) * r, W(STILL, 0.0))
      } else if (u < 0.2) {
        const r = Math.sqrt(rnd()) * 0.05
        put(i, Math.cos(a) * r, rnd() * 2.2 - 2, Math.sin(a) * r, W(FALL, 1))
      } else if (u < 0.62) {
        // Queue: fills the cone up to a level
        const y = 1.75 * Math.cbrt(rnd()) + 0.02
        const r = radius(y) * Math.sqrt(rnd()) * 0.94
        put(i, Math.cos(a) * r, y, Math.sin(a) * r, W(STILL, 0.28))
      } else {
        // Sent: a pile on the floor
        const top = 1.5
        const h = top * (1 - Math.cbrt(rnd()))
        const r = 1.72 * (1 - h / top) * Math.sqrt(rnd())
        put(i, Math.cos(a) * r, -2.46 + h, Math.sin(a) * r, W(STILL, 1))
      }
    }
  }, 3)

/** Likelihood by impact. Column height is the score, 1 to 25. */
export const matrix = () =>
  make((put, rnd) => {
    const cells: { l: number; m: number; score: number }[] = []
    for (let l = 1; l <= 5; l++) for (let m = 1; m <= 5; m++) cells.push({ l, m, score: l * m })
    // Dots shared out by surface area so every column looks equally solid.
    const side = 0.78
    const height = (s: number) => 0.12 + s * 0.115
    const area = cells.map((c) => side * side + 4 * side * height(c.score))
    const sum = area.reduce((a, b) => a + b)
    let i = 0
    cells.forEach((c, k) => {
      const n = k === cells.length - 1 ? COUNT - i : Math.round((area[k] / sum) * COUNT)
      const h = height(c.score)
      const accent = c.score >= 15 ? 1 : c.score >= 10 ? 0.42 : c.score >= 5 ? 0.18 : 0
      for (let j = 0; j < n && i < COUNT; j++, i++) {
        let x = (rnd() - 0.5) * side
        let z = (rnd() - 0.5) * side
        let y = h
        if (rnd() * area[k] > side * side) {
          y = rnd() * h
          const edge = (rnd() < 0.5 ? -0.5 : 0.5) * side
          if (rnd() < 0.5) x = edge
          else z = edge
        }
        put(i, (c.l - 3) * 1.02 + x, y - 1.5, (3 - c.m) * 1.02 + z, W(STILL, accent))
      }
    })
  }, 4)

/** Two charging bays above one heartbeat. */
export const bays = () =>
  make((put, rnd) => {
    for (let i = 0; i < COUNT; i++) {
      const u = rnd()
      if (u < 0.2) {
        put(i, (rnd() - 0.5) * 6.6, -1.95 + (rnd() - 0.5) * 0.05, (rnd() - 0.5) * 0.08, W(BEAT, 1))
        continue
      }
      const live = u < 0.62
      const cx = live ? 1.65 : -1.65
      const a = rnd() * Math.PI * 2
      const cap = rnd()
      const R = 1.02
      let r = R
      let y = rnd() * 2.9 - 1.1
      if (cap < 0.22) {
        r = Math.sqrt(rnd()) * R
        y = cap < 0.11 ? 1.8 : -1.1
      } else if (cap < 0.3) {
        // Terminal
        r = 0.36
        y = 1.8 + rnd() * 0.32
      }
      const charged = live && y < 1.15
      put(i, cx + Math.cos(a) * r, y, Math.sin(a) * r, W(STILL, live ? (charged ? 1 : 0.14) : 0))
    }
  }, 5)

/** Normal curve with the top 4% marked. */
export const bell = () =>
  make((put, rnd) => {
    const density = (x: number) => Math.exp((-x * x) / 2)
    // 1.751 standard deviations is the 96th percentile.
    for (let i = 0; i < COUNT; i++) {
      let x = 0
      do x = Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())
      while (Math.abs(x) > 3.1)
      const top = x > 1.751
      const y = rnd() * density(x) * 3.4
      put(i, x * 1.18, y - 1.6 + (top ? 0.12 : 0), (rnd() - 0.5) * 0.7, W(STILL, top ? 1 : 0.04))
    }
  }, 6)
