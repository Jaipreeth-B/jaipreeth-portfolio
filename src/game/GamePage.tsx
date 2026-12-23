import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { certifications, education, profile, asset } from '../data/profile'
import { experience } from '../data/experience'
import { gameSkills, isleFacts, isleSystems } from '../data/games'
import { JumpLink, RouteLink } from '../shared/route'
import { hasWebGL, useReducedMotion, useSteps } from '../shared/hooks'
import { CreatureLab } from './CreatureLab'
import { Hud } from './Hud'
import { MoonDemo, TicTacToe } from './MiniGames'
import { TextAdventure } from './TextAdventure'
import { shots, tour } from './island/shots'
import { sound } from './island/sound'
import { useIsland } from './island/world'
import './game.css'

const Island = lazy(() => import('./island/Island'))
const [mentor, internship] = experience

/** One stop on the flight around the island. `shot` is its index in shots.ts. */
function Chapter({ id, shot, className = '', children }: { id?: string; shot: number; className?: string; children: ReactNode }) {
  return (
    <section className={`chapter card-${shots[shot].side === 'right' ? 'left' : 'right'}`} id={id} data-step>
      <div className={`card ${className}`}>{children}</div>
    </section>
  )
}

export default function GamePage() {
  const page = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [audio, setAudio] = useState(false)
  const calm = useReducedMotion()
  const playing = useIsland((s) => s.playing)
  const setPlaying = useIsland((s) => s.setPlaying)
  const can3d = hasWebGL()

  useSteps(page, (value) => {
    tour.progress = value
  })

  useEffect(() => {
    tour.smooth = tour.progress
    return () => {
      setPlaying(false)
      tour.progress = tour.smooth = tour.chapter = 0
    }
  }, [setPlaying])

  useEffect(() => {
    document.documentElement.classList.toggle('playing', playing)
    if (playing) scrollTo(0, 0)
    return () => document.documentElement.classList.remove('playing')
  }, [playing])

  return (
    <div className="game" ref={page}>
      <header className="game-nav">
        <JumpLink to="top" className="game-logo">
          JB
        </JumpLink>
        <nav aria-label="Sections">
          <JumpLink to="about">About</JumpLink>
          <JumpLink to="isle">Isle of Echoes</JumpLink>
          <JumpLink to="games">Games</JumpLink>
          <JumpLink to="path">Path</JumpLink>
          <JumpLink to="contact">Contact</JumpLink>
        </nav>
        <RouteLink to="software" className="game-switch">
          Software side
        </RouteLink>
      </header>

      <div className="world" data-ready={ready}>
        <img className="world-poster" src={asset('img/island-colour.webp')} alt="" />
        {can3d && (
          <Suspense fallback={null}>
            <Island still={calm && !playing} onReady={() => setReady(true)} />
          </Suspense>
        )}
        {can3d && (
          <button type="button" className="sound-toggle" aria-pressed={audio} onClick={() => setAudio(sound.toggle())}>
            Sound {audio ? 'on' : 'off'}
          </button>
        )}
        <Hud />
      </div>

      <main inert={playing}>
        <section className="opening" id="top" data-step>
          <h1>
            Jaipreeth <br />
            Balla
          </h1>
          <p className="bubble">Gameplay and systems engineer. I build enemy AI, procedural creatures and the tools behind them, in Unity and C#.</p>
          <div className="opening-actions">
            {can3d && (
              <button type="button" className="btn btn-big" onClick={() => setPlaying(true)} disabled={!ready}>
                {ready ? 'Play the island' : 'Drawing the island'}
              </button>
            )}
            <JumpLink to="about" className="btn btn-big btn-plain">
              Take the tour
            </JumpLink>
          </div>
        </section>

        <Chapter id="about" shot={1}>
          <h2>I build games from the systems up</h2>
          <p>
            I am a computer science student in Hyderabad, graduating in 2027. Most of my time goes into the parts of a game you feel but never see: how a creature decides
            where you are, how a sound travels around a corner, why a hit lands with weight.
          </p>
          <p>
            I care about performance and tooling as much as play. I write non-allocating physics queries, drive designs from data, and build editor tools so that the next
            change is quick. I also have backend experience in Go, PostgreSQL and Redis for client-server work.
          </p>
        </Chapter>

        <Chapter id="isle" shot={2} className="card-dusk">
          <h2>Isle of Echoes</h2>
          <p className="lead">
            A first-person survival-horror game in Unity 6, built as a personal project. You are hunted by creatures that listen, so every footstep is a decision.
          </p>
          <dl className="facts">
            {isleFacts.map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        </Chapter>

        <Chapter shot={3}>
          <CreatureLab />
        </Chapter>

        <Chapter shot={4} className="card-dusk card-wide">
          <h3 className="card-title">How it works inside</h3>
          <ul className="systems">
            {isleSystems.map((s) => (
              <li key={s.name}>
                <h4>{s.name}</h4>
                <p>{s.text}</p>
              </li>
            ))}
          </ul>
          <p className="isle-note">
            This island borrows the same rules: creatures hear with 2.2 times gain, hills block sound, and thunder hides your steps. The Unity repository is private, so{' '}
            <a href={`mailto:${profile.email}?subject=Isle of Echoes`}>email me</a> for a walkthrough of the code.
          </p>
        </Chapter>

        <Chapter id="games" shot={5}>
          <h2>Skyline Dash</h2>
          <p>
            A 2D platformer in Unity, made by a team. My part was the health system and its health bar, five moons that wane a quarter at a time. I also added respawning and
            fixed the camera at the start of level one.
          </p>
          <MoonDemo />
          <a href="https://github.com/AdepuPranav/Skyline-Dash">Source on GitHub</a>
        </Chapter>

        <Chapter id="bird" shot={6}>
          <h2>Flappy Bird</h2>
          <p>
            A physics-based arcade game in Unity: Rigidbody movement, real-time collisions, a timed pipe spawner that cleans up after itself, and input that feels the same at
            any frame rate.
          </p>
          <a href="https://github.com/Jaipreeth-B/Flappy-Bird">Source and Windows build</a>
        </Chapter>

        <Chapter id="adventure" shot={7}>
          <h2>Text-based adventure</h2>
          <p>
            Written in Java with Swing, using inheritance and polymorphism for its monsters and weapons. This is a port with the same rooms and the same odds. Excalibur is a
            5% find.
          </p>
          <TextAdventure />
          <a href="https://github.com/Jaipreeth-B/Text-Based-Adventure-Game">Java source on GitHub</a>
        </Chapter>

        <Chapter id="tiles" shot={8}>
          <h2>Tic-tac-toe</h2>
          <p>Where it started, in first year: C, one array for the board, and a win check. This version adds an opponent, and the stone tiles follow your moves.</p>
          <TicTacToe />
        </Chapter>

        <Chapter id="skills" shot={9} className="card-sun">
          <h2>What I work with</h2>
          <dl className="loadout">
            {gameSkills.map((s) => (
              <div key={s.group}>
                <dt>{s.group}</dt>
                <dd>{s.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </Chapter>

        <Chapter id="path" shot={10}>
          <h2>Mentor camp</h2>
          {[mentor, internship].map((e) => (
            <div className="entry" key={e.org}>
              <h3>
                {e.role} at {e.org}
              </h3>
              <p className="when">{e.when}</p>
              <p>{e.text}</p>
            </div>
          ))}
        </Chapter>

        <Chapter id="gate" shot={11}>
          <h2>96th percentile in GATE CS 2026</h2>
          <p>That is the top 4% of candidates in the national graduate aptitude test. I have also solved more than 350 algorithm problems, with a peak LeetCode rating of 1716.</p>
          <div className="entry">
            <h3>{education.degree}</h3>
            <p className="when">
              {education.years}, CGPA {education.cgpa}
            </p>
            <p>
              {education.school}, {education.place}.
            </p>
          </div>
          <div className="entry">
            <h3>Certificates</h3>
            <p>{certifications.join('. ')}.</p>
          </div>
        </Chapter>

        <Chapter id="contact" shot={12} className="card-coral">
          <h2>Looking for a gameplay programmer?</h2>
          <p>I would like to work on gameplay, AI or tools. Email is the best way to reach me.</p>
          <a className="ending-mail" href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
          <ul className="ending-links">
            <li>
              <a href={profile.resume.game}>Game developer résumé (PDF)</a>
            </li>
            <li>
              <a href={profile.github}>GitHub</a>
            </li>
            <li>
              <a href={profile.linkedin}>LinkedIn</a>
            </li>
            <li>
              <a href={profile.codingStats}>Coding stats</a>
            </li>
            <li>
              <RouteLink to="software">Software side</RouteLink>
            </li>
          </ul>
          <p className="tbc">
            <span lang="ja" aria-hidden="true">
              つづく
            </span>
            To be continued
          </p>
        </Chapter>
      </main>
    </div>
  )
}
