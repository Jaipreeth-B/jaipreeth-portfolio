import { useEffect, useState } from 'react'
import { landmarks } from '../data/games'
import { jumpTo } from '../shared/route'
import { useMedia } from '../shared/hooks'
import { MoonBar } from './MiniGames'
import { echo, useIsland, type CreatureState } from './island/world'

const mood: Record<CreatureState, string> = {
  patrol: 'It has not heard you',
  investigate: 'It heard something',
  search: 'It is searching',
  chase: 'It is chasing you',
  retreat: 'It is backing off',
}

export function Hud() {
  const { playing, found, card, health, creature, noise, storm, hit, setPlaying, closeCard } = useIsland()
  const touch = useMedia('(pointer: coarse)')
  const [boom, setBoom] = useState(0)

  useEffect(() => {
    if (!hit) return
    setBoom(hit)
    const id = setTimeout(() => setBoom(0), 620)
    return () => clearTimeout(id)
  }, [hit])

  if (!playing) return null
  const place = landmarks.find((l) => l.id === card)
  const all = found.length === landmarks.length

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="hud-box">
          <MoonBar health={health} />
          <p>
            {found.length} of {landmarks.length} places found
          </p>
        </div>
        <div className="hud-box hud-creature" data-state={creature}>
          <p aria-live="polite">{mood[creature]}</p>
          <div className="noise" role="img" aria-label="Noise you are making">
            <i style={{ transform: `scaleX(${noise})` }} />
          </div>
          <p>{storm ? 'Thunder. Your noise drops to 5%.' : 'Your noise'}</p>
        </div>
        <button type="button" className="hud-exit" onClick={() => setPlaying(false)}>
          Leave island
        </button>
      </div>

      {place && (
        <div className="hud-card" role="status">
          <h2>{place.title}</h2>
          <p>{place.line}</p>
          <div>
            <button
              
              type="button"
              className="btn"
              onClick={() => {
                setPlaying(false)
                // The page is hidden during play, so wait until it is back.
                setTimeout(() => jumpTo(place.section), 60)
              }}
            >
              Read about it
            </button>
            <button type="button" className="btn btn-plain" onClick={closeCard}>
              Keep exploring
            </button>
          </div>
          {all && <p>That was the last one. The whole island is in colour now.</p>}
        </div>
      )}

      <div className="hud-bottom">
        <p className="hud-help">
          {touch
            ? 'Tap the ground to walk. Drag to look around. Press Echo beside a red marker.'
            : 'Move with WASD or the arrow keys, or click the ground. Drag to look around. Hold Shift to sneak. Press Space beside a red marker to send an echo.'}
        </p>
        <button type="button" className="echo-button" onClick={echo}>
          Echo
        </button>
      </div>

      {boom > 0 && (
        <div className="boom" key={boom} aria-hidden="true">
          <span lang="ja">ドン</span>
        </div>
      )}
    </div>
  )
}
