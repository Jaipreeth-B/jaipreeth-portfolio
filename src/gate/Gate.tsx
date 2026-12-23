import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { asset, profile } from '../data/profile'
import { RouteLink } from '../shared/route'
import './gate.css'

type Side = 'game' | 'software'

const image = (name: string) => ({ backgroundImage: `url(${asset(`img/${name}.webp`)})` }) as CSSProperties

export default function Gate() {
  const root = useRef<HTMLElement>(null)
  const [side, setSide] = useState<Side | null>(null)
  const [aimed, setAimed] = useState(false)

  useEffect(() => {
    // Fetch the chosen world's code while the visitor is still deciding.
    const id = setTimeout(() => {
      void import('../game/GamePage')
      void import('../software/SoftwarePage')
    }, 1200)
    return () => clearTimeout(id)
  }, [])

  const aim = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') return
    root.current!.style.setProperty('--mx', `${e.clientX}px`)
    root.current!.style.setProperty('--my', `${e.clientY}px`)
    setAimed(true)
  }

  return (
    <main className="gate" ref={root} data-side={side} data-aimed={aimed} onPointerMove={aim} onPointerLeave={() => setAimed(false)}>
      <h1 className="sr-only">Jaipreeth Balla. One engineer, two portfolios.</h1>

      <RouteLink to="software" className="half half-software" onPointerEnter={() => setSide('software')} onPointerLeave={() => setSide(null)} onFocus={() => setSide('software')} onBlur={() => setSide(null)}>
        <span className="art" style={image('dots-grey')} />
        <span className="art art-lit" style={image('dots-blue')} />
        <span className="name" aria-hidden="true">
          Jaipreeth
          <br />
          Balla
        </span>
        <span className="offer">
          <strong>Software engineering</strong>
          <span>Go backends, job queues, AI agents on AWS and real-time C++</span>
          <em>Enter the software side</em>
        </span>
      </RouteLink>

      <RouteLink to="game" className="half half-game" onPointerEnter={() => setSide('game')} onPointerLeave={() => setSide(null)} onFocus={() => setSide('game')} onBlur={() => setSide(null)}>
        <span className="art" style={image('island-manga')} />
        <span className="art art-lit" style={image('island-colour')} />
        <span className="name" aria-hidden="true">
          Jaipreeth
          <br />
          Balla
        </span>
        <span className="offer">
          <strong>Game development</strong>
          <span>Unity, enemy AI, procedural creatures, and an island you can walk around</span>
          <em>Enter the game side</em>
        </span>
      </RouteLink>

      <nav className="gate-links" aria-label="Quick links">
        <a href={profile.resume.game}>Game résumé</a>
        <a href={profile.resume.software}>Software résumé</a>
        <a href={profile.github}>GitHub</a>
        <a href={profile.linkedin}>LinkedIn</a>
      </nav>
    </main>
  )
}
