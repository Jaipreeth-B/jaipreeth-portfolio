import { useMemo } from 'react'
import { useBoard } from './board'
import { hatch, partCount, slotCount } from './creature'

/** Controls for the 3D creature standing beside this card. */
export function CreatureLab() {
  const seed = useBoard((s) => s.seed)
  const creature = useMemo(() => hatch(seed), [seed])
  const setSeed = (n: number) => useBoard.setState({ seed: Math.min(999999, Math.max(0, Math.floor(n || 0))) })
  const max = 5.3

  return (
    <>
      <h3 className="card-title">Hatch a creature</h3>
      <p>
        The same seed always gives the same creature. This is a small web version of the generator, with {partCount} parts across {slotCount} slots.
      </p>
      <form
        className="lab-form"
        onSubmit={(e) => {
          e.preventDefault()
          setSeed(Math.random() * 9000 + 1000)
        }}
      >
        <label htmlFor="seed">Seed</label>
        <input id="seed" type="number" min="0" max="999999" value={seed} onChange={(e) => setSeed(Number(e.target.value))} />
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
        {creature.eyeless ? 'Eyeless, so it hunts by sound with 2.2 times the hearing.' : `Built from: ${creature.names.join(', ')}.`}
      </p>
    </>
  )
}
