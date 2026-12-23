import { landmarks, type LandmarkId } from '../../data/games'

/**
 * Where the camera stands for each part of the page. The order matches the
 * [data-step] sections in GamePage. Terrain keeps trees out of these views.
 */
export interface Shot {
  /** Ground point being looked at. */
  at: [x: number, z: number]
  /** Camera offset from that point. */
  from: [x: number, up: number, z: number]
  /** How far above the ground to look. */
  look: number
  /** Side of the screen the subject sits on. The card takes the other. */
  side: 'left' | 'right'
  /** Radius that stays in colour while this shot is on screen. */
  colour: number
}

const place = (id: LandmarkId): [number, number] => {
  const l = landmarks.find((m) => m.id === id)!
  return [l.x, l.z]
}

export const HERO_AT: [number, number] = [1, 13.2]
export const CREATURE_AT: [number, number] = [-1.6, -4.6]

export const shots: Shot[] = [
  { at: [0, 0], from: [5, 11, 42], look: 3.3, side: 'right', colour: 0 },
  { at: HERO_AT, from: [-1.3, 1.25, 4.4], look: 0.85, side: 'right', colour: 17 },
  { at: place('bell'), from: [4.5, 2.2, 11], look: 1.9, side: 'right', colour: 17 },
  { at: CREATURE_AT, from: [1.6, 1.7, 6.2], look: 1.35, side: 'left', colour: 17 },
  { at: [-3, -5], from: [-13, 9, 17], look: 1.5, side: 'right', colour: 22 },
  { at: place('skyline'), from: [-1.5, 2.4, 9], look: 1.9, side: 'left', colour: 17 },
  { at: place('pipes'), from: [1.5, 1.8, 8], look: 1.7, side: 'right', colour: 17 },
  { at: place('sword'), from: [-2, 1.5, 6.6], look: 1.3, side: 'left', colour: 17 },
  { at: place('tiles'), from: [0.4, 6.4, 5.4], look: 0.1, side: 'right', colour: 17 },
  { at: [0, 0], from: [24, 24, 24], look: 0, side: 'left', colour: 34 },
  { at: place('camp'), from: [1.4, 2.5, 7.2], look: 0.9, side: 'right', colour: 17 },
  { at: place('gate'), from: [4.4, 1.9, 8.4], look: 1.9, side: 'left', colour: 17 },
  { at: [-2, 2], from: [9, 5.5, 34], look: 6.5, side: 'right', colour: 44 },
]

/** Scroll position in units of shots, written by the page and read by the camera. */
export const tour = { progress: 0, smooth: 0, chapter: 0 }
