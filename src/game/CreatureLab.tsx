import { useMemo, useState, type ReactNode } from 'react'
import { mulberry32 } from './island/terrain'

/**
 * A web sketch of the creature generator in Isle of Echoes. One seed picks one
 * part per slot, and the parts, not a separate stat sheet, decide the senses.
 */
interface Part {
  name: string
  sight?: number
  hearing?: number
  smell?: number
  draw: (c: Palette) => ReactNode
}
interface Palette {
  skin: string
  deep: string
  pop: string
}

const INK = '#16121f'
const line = { stroke: INK, strokeWidth: 5, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

const slots: Record<string, Part[]> = {
  back: [
    { name: 'bare back', draw: () => null },
    {
      name: 'spine plates',
      draw: (c) => <path d="M88 150l-16-44 36 22 8-50 30 38 26-46 18 46 38-24-8 48z" fill={c.pop} {...line} />,
    },
    {
      name: 'moth wings',
      draw: (c) => (
        <>
          <path d="M100 170C30 60 0 110 18 160s50 50 84 34z" fill={c.pop} {...line} />
          <path d="M220 170c70-110 100-60 82-10s-50 50-84 34z" fill={c.pop} {...line} />
          <circle cx="46" cy="136" r="11" fill={c.deep} {...line} />
          <circle cx="274" cy="136" r="11" fill={c.deep} {...line} />
        </>
      ),
    },
    {
      name: 'long tail',
      draw: (c) => <path d="M210 230c60 20 90-10 80-60-4-24-34-18-28 2 8 26-18 34-58 18z" fill={c.skin} {...line} />,
    },
  ],
  limbs: [
    {
      name: 'stumps',
      draw: (c) => (
        <>
          <path d="M112 236v34h32v-34M176 236v34h32v-34" fill={c.deep} {...line} />
        </>
      ),
    },
    {
      name: 'spider legs',
      hearing: 0.2,
      draw: () => (
        <g fill="none" {...line} strokeWidth={9}>
          <path d="M104 200l-46-30-24 88M106 220l-34-6-10 56M216 200l46-30 24 88M214 220l34-6 10 56" />
        </g>
      ),
    },
    {
      name: 'digger claws',
      draw: (c) => (
        <>
          <path d="M96 190c-44 4-54 34-44 66l12-12 6 20 10-20 14 12c-4-24 2-32 20-36zM224 190c44 4 54 34 44 66l-12-12-6 20-10-20-14 12c4-24-2-32-20-36z" fill={c.pop} {...line} />
          <path d="M126 236v32h26v-32M170 236v32h26v-32" fill={c.deep} {...line} />
        </>
      ),
    },
    {
      name: 'stilts',
      sight: 0.2,
      draw: () => (
        <g fill="none" {...line} strokeWidth={8}>
          <path d="M126 226l-12 48h-14M194 226l12 48h14" />
        </g>
      ),
    },
  ],
  body: [
    { name: 'round', draw: (c) => <path d="M160 100c60 0 84 40 80 86s-36 60-80 60-76-14-80-60 20-86 80-86z" fill={c.skin} {...line} /> },
    { name: 'pear', draw: (c) => <path d="M160 92c40 0 48 30 56 64s34 90-56 90-64-56-56-90 16-64 56-64z" fill={c.skin} {...line} /> },
    { name: 'boulder', draw: (c) => <path d="M112 110l58-14 54 28 16 60-26 54-104 6-30-44 6-60z" fill={c.skin} {...line} /> },
    { name: 'ghost', draw: (c) => <path d="M160 88c56 0 70 44 70 90v72l-24-18-22 20-24-20-24 20-22-20-24 18v-72c0-46 14-90 70-90z" fill={c.skin} {...line} /> },
    { name: 'lurker', draw: (c) => <path d="M160 128c70 0 104 30 104 74 0 34-40 44-104 44S56 236 56 202c0-44 34-74 104-74z" fill={c.skin} {...line} /> },
  ],
  ears: [
    { name: 'no ears', hearing: -0.5, draw: () => null },
    {
      name: 'bat ears',
      hearing: 0.9,
      draw: (c) => (
        <>
          <path d="M122 124C84 90 74 50 80 22c34 12 62 48 66 86z" fill={c.skin} {...line} />
          <path d="M198 124c38-34 48-74 42-102-34 12-62 48-66 86z" fill={c.skin} {...line} />
          <path d="M122 106c-18-20-26-42-28-60 18 12 32 34 38 56zM198 106c18-20 26-42 28-60-18 12-32 34-38 56z" fill={c.pop} />
        </>
      ),
    },
    {
      name: 'horns',
      draw: () => (
        <path d="M120 126C84 118 74 84 86 54c10 22 26 34 50 48zM200 126c36-8 46-42 34-72-10 22-26 34-50 48z" fill="#fff4e2" {...line} />
      ),
    },
    {
      name: 'antennae',
      hearing: 0.4,
      smell: 0.5,
      draw: (c) => (
        <>
          <path d="M140 112c-8-40-26-58-50-60M180 112c8-40 26-58 50-60" fill="none" {...line} />
          <circle cx="86" cy="52" r="12" fill={c.pop} {...line} />
          <circle cx="234" cy="52" r="12" fill={c.pop} {...line} />
        </>
      ),
    },
  ],
  eyes: [
    { name: 'eyeless', sight: -9, draw: (c) => <path d="M118 160c14 8 26 8 38 0M166 160c14 8 26 8 38 0" fill="none" {...line} stroke={c.deep} /> },
    {
      name: 'cyclops eye',
      sight: 0.3,
      draw: () => (
        <>
          <circle cx="160" cy="156" r="26" fill="#fff" {...line} />
          <circle cx="164" cy="158" r="11" fill={INK} />
          <circle cx="168" cy="153" r="4" fill="#fff" />
        </>
      ),
    },
    {
      name: 'wide eyes',
      sight: 0.8,
      draw: (c) => (
        <>
          {[130, 190].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="156" rx="20" ry="25" fill="#fff" {...line} />
              <ellipse cx={x} cy="160" rx="12" ry="17" fill={c.pop} />
              <ellipse cx={x} cy="162" rx="7" ry="11" fill={INK} />
              <circle cx={x + 5} cy="151" r="5" fill="#fff" />
            </g>
          ))}
        </>
      ),
    },
    {
      name: 'four beads',
      sight: 0.5,
      draw: () => (
        <g fill={INK}>
          <circle cx="126" cy="156" r="9" />
          <circle cx="148" cy="146" r="6" />
          <circle cx="172" cy="146" r="6" />
          <circle cx="194" cy="156" r="9" />
        </g>
      ),
    },
  ],
  mouth: [
    { name: 'grin', draw: () => <path d="M124 198c20 26 52 26 72 0z" fill="#fff" {...line} /> },
    { name: 'fangs', draw: () => <path d="M122 196h76l-10 0-8 20-8-20h-24l-8 20-8-20z" fill="#fff" {...line} /> },
    {
      name: 'snout',
      smell: 0.9,
      draw: (c) => (
        <>
          <ellipse cx="160" cy="198" rx="32" ry="21" fill={c.pop} {...line} />
          <ellipse cx="150" cy="198" rx="5" ry="8" fill={INK} />
          <ellipse cx="170" cy="198" rx="5" ry="8" fill={INK} />
        </>
      ),
    },
    {
      name: 'howling mouth',
      draw: (c) => (
        <>
          <ellipse cx="160" cy="206" rx="22" ry="27" fill={INK} />
          <path d="M146 218c6-10 22-10 28 0-4 14-24 14-28 0z" fill={c.pop} />
        </>
      ),
    },
  ],
}

const palettes: Palette[] = [
  { skin: '#8d6bd1', deep: '#4a2f86', pop: '#ff8fa3' },
  { skin: '#2fb5a8', deep: '#12635f', pop: '#ffd23f' },
  { skin: '#ff7a5c', deep: '#a63a2c', pop: '#ffe9a8' },
  { skin: '#5a78e6', deep: '#26358f', pop: '#ffb35c' },
  { skin: '#9ccf5a', deep: '#4c7a2a', pop: '#ff6f91' },
]

/** Drawing order, back to front. */
const order = ['back', 'limbs', 'ears', 'body', 'eyes', 'mouth'] as const

function hatch(seed: number) {
  const rnd = mulberry32(seed)
  const parts = order.map((slot) => slots[slot][Math.floor(rnd() * slots[slot].length)])
  const palette = palettes[Math.floor(rnd() * palettes.length)]
  const eyeless = parts[4].name === 'eyeless'
  const sum = (k: 'sight' | 'hearing' | 'smell') => Math.max(0, parts.reduce((n, p) => n + (p[k] ?? 0), 1))
  return {
    parts,
    palette,
    eyeless,
    senses: [
      { name: 'Sight', value: eyeless ? 0 : sum('sight') },
      { name: 'Hearing', value: sum('hearing') * (eyeless ? 2.2 : 1) },
      { name: 'Smell', value: sum('smell') },
    ],
  }
}

const total = Object.values(slots).reduce((n, s) => n + s.length, 0)
const FIRST = 2207

export function CreatureLab() {
  const [seed, setSeed] = useState(FIRST)
  const creature = useMemo(() => hatch(seed), [seed])
  const max = 5.3

  return (
    <div className="lab">
      <div className="lab-stage">
        <svg key={seed} viewBox="0 0 320 290" role="img" aria-label={`Creature ${seed}: ${creature.parts.map((p) => p.name).join(', ')}`}>
          <ellipse cx="160" cy="272" rx="104" ry="12" fill={INK} opacity=".28" />
          {creature.parts.map((p, i) => (
            <g key={order[i]}>{p.draw(creature.palette)}</g>
          ))}
        </svg>
      </div>
      <div className="lab-side">
        <h3>Hatch a creature</h3>
        <p>
          The same seed always gives the same creature. This is a small web version with {total} parts across {order.length} slots.
        </p>
        <form
          className="lab-form"
          onSubmit={(e) => {
            e.preventDefault()
            setSeed(Math.floor(Math.random() * 9000) + 1000)
          }}
        >
          <label htmlFor="seed">Seed</label>
          <input id="seed" type="number" min="0" max="999999" value={seed} onChange={(e) => setSeed(Math.min(999999, Math.max(0, Math.floor(Number(e.target.value) || 0))))} />
          <button type="submit">New seed</button>
        </form>
        <dl className="senses">
          {creature.senses.map((s) => (
            <div key={s.name}>
              <dt>{s.name}</dt>
              <dd>
                <i style={{ width: `${Math.max(s.value ? 3 : 0, (s.value / max) * 100)}%` }} />
                <span>{s.value.toFixed(1)}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="lab-note" aria-live="polite">
          {creature.eyeless ? 'Eyeless, so it hunts by sound with 2.2 times the hearing.' : `Built from: ${creature.parts.map((p) => p.name).join(', ')}.`}
        </p>
      </div>
    </div>
  )
}
