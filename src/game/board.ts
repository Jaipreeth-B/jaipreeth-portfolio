import { create } from 'zustand'

export type Cell = 'X' | 'O' | null
export const FIRST_SEED = 2207
export const MAX_MOONS = 5

/** State shared by the cards and the 3D objects they control. */
export const useBoard = create(() => ({
  cells: Array<Cell>(9).fill(null),
  moons: 4.5,
  seed: FIRST_SEED,
}))
