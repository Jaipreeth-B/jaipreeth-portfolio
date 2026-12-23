import { mulberry32 } from './island/random'

/**
 * A web sketch of the creature generator in Isle of Echoes. One seed picks one
 * part per slot, and the parts, not a separate stat sheet, decide the senses.
 */
interface Part {
  name: string
  sight?: number
  hearing?: number
  smell?: number
}

export const slots = {
  back: [{ name: 'bare back' }, { name: 'spine plates' }, { name: 'moth wings' }, { name: 'long tail' }],
  limbs: [{ name: 'stumps' }, { name: 'spider legs', hearing: 0.2 }, { name: 'digger claws' }, { name: 'stilts', sight: 0.2 }],
  ears: [{ name: 'no ears', hearing: -0.5 }, { name: 'bat ears', hearing: 0.9 }, { name: 'horns' }, { name: 'antennae', hearing: 0.4, smell: 0.5 }],
  body: [{ name: 'round' }, { name: 'pear' }, { name: 'boulder' }, { name: 'ghost' }, { name: 'lurker' }],
  eyes: [{ name: 'eyeless', sight: -9 }, { name: 'cyclops eye', sight: 0.3 }, { name: 'wide eyes', sight: 0.8 }, { name: 'four beads', sight: 0.5 }],
  mouth: [{ name: 'grin' }, { name: 'fangs' }, { name: 'snout', smell: 0.9 }, { name: 'howling mouth' }],
} satisfies Record<string, Part[]>

export type Slot = keyof typeof slots
const order: Slot[] = ['back', 'limbs', 'ears', 'body', 'eyes', 'mouth']

const palettes = [
  { skin: '#8d6bd1', deep: '#4a2f86', pop: '#ff8fa3' },
  { skin: '#2fb5a8', deep: '#12635f', pop: '#ffd23f' },
  { skin: '#ff7a5c', deep: '#a63a2c', pop: '#ffe9a8' },
  { skin: '#5a78e6', deep: '#26358f', pop: '#ffb35c' },
  { skin: '#9ccf5a', deep: '#4c7a2a', pop: '#ff6f91' },
]
export type Palette = (typeof palettes)[number]

export const partCount = order.reduce((n, s) => n + slots[s].length, 0)
export const slotCount = order.length

export function hatch(seed: number) {
  const rnd = mulberry32(seed)
  const parts = {} as Record<Slot, string>
  const chosen: Part[] = order.map((slot) => {
    const part = slots[slot][Math.floor(rnd() * slots[slot].length)]
    parts[slot] = part.name
    return part
  })
  const palette = palettes[Math.floor(rnd() * palettes.length)]
  const eyeless = parts.eyes === 'eyeless'
  const sum = (k: 'sight' | 'hearing' | 'smell') => Math.max(0, chosen.reduce((n, p) => n + (p[k] ?? 0), 1))
  return {
    parts,
    names: chosen.map((p) => p.name),
    palette,
    eyeless,
    senses: [
      { name: 'Sight', value: eyeless ? 0 : sum('sight') },
      { name: 'Hearing', value: sum('hearing') * (eyeless ? 2.2 : 1) },
      { name: 'Smell', value: sum('smell') },
    ],
  }
}
