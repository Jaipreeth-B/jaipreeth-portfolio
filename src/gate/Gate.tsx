import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { asset, profile } from '../data/profile'
import { hasWebGL, useMedia, useReducedMotion } from '../shared/hooks'
import { RouteLink } from '../shared/route'
import type { GateState } from './GateScene'
import './gate.css'

const GateScene = lazy(() => import('./GateScene'))

type Side = 'game' | 'software'

export default function Gate() {
  const root = useRef<HTMLElement>(null)
  const [side, setSide] = useState<Side | null>(null)
  const [ready, setReady] = useState(false)
  const calm = useReducedMotion()
  const tall = useMedia('(max-width: 760px), (max-aspect-ratio: 1/1)')
  const scene = useRef<GateState>({ cut: tall ? 0.52 : 0.54, slant: tall ? 0.035 : 0.07, aim: null })
  const can3d = hasWebGL()

  // The slash leans towards whichever side you are looking at. One value drives the 3D and the page.
  useEffect(() => {
    const rest = tall ? 0.52 : 0.54
    const goal = side === 'game' ? rest + 0.1 : side === 'software' ? rest - 0.1 : rest
    scene.current.slant = tall ? 0.035 : 0.07
    let frame = 0
    const step = () => {
      const s = scene.current
      s.cut += (goal - s.cut) * (calm ? 1 : 0.12)
      if (Math.abs(goal - s.cut) < 0.0005) s.cut = goal
      root.current?.style.setProperty('--cut', `${s.cut * 100}%`)
      root.current?.style.setProperty('--slant', `${s.slant * 100}%`)
      if (s.cut !== goal) frame = requestAnimationFrame(step)
    }
    step()
    return () => cancelAnimationFrame(frame)
  }, [side, tall, calm])

  useEffect(() => {
    // Fetch the chosen world's code while the visitor is still deciding.
    const id = setTimeout(() => {
      void import('../game/GamePage')
      void import('../software/SoftwarePage')
    }, 1500)
    return () => clearTimeout(id)
  }, [])

  const hover = (s: Side) => ({
    onPointerEnter: () => setSide(s),
    onPointerLeave: () => setSide(null),
    onFocus: () => setSide(s),
    onBlur: () => setSide(null),
  })

  return (
    <main className="gate" ref={root} data-ready={ready}>
      <h1 className="sr-only">Jaipreeth Balla. One engineer, two portfolios.</h1>
      <div className="gate-still gate-still-software" style={{ backgroundImage: `url(${asset('img/dots-blue.webp')})` }} />
      <div className="gate-still gate-still-game" style={{ backgroundImage: `url(${asset('img/island-colour.webp')})` }} />
      {can3d && (
        <Suspense fallback={null}>
          <GateScene state={scene} calm={calm} onReady={() => setReady(true)} />
        </Suspense>
      )}
      <div className="gate-slash" />

      <RouteLink to="game" className="half half-game" {...hover('game')}>
        <span className="offer">
          <strong>Game development</strong>
          <span>Unity, enemy AI, procedural creatures, and an island you can walk around</span>
          <em>Enter the game side</em>
        </span>
      </RouteLink>
      <RouteLink to="software" className="half half-software" {...hover('software')}>
        <span className="offer">
          <strong>Software engineering</strong>
          <span>Go backends, job queues, AI agents on AWS and real-time C++</span>
          <em>Enter the software side</em>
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
