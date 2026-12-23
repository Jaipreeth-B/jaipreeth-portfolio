import { lazy, Suspense, useEffect, useState } from 'react'
import { certifications, education, profile, asset } from '../data/profile'
import { experience } from '../data/experience'
import { gameSkills, isleFacts, isleSystems } from '../data/games'
import { JumpLink, RouteLink } from '../shared/route'
import { hasWebGL, useOnScreen, useReducedMotion } from '../shared/hooks'
import { CreatureLab } from './CreatureLab'
import { Hud } from './Hud'
import { BirdPanel, MoonDemo, TicTacToe } from './MiniGames'
import { TextAdventure } from './TextAdventure'
import { sound } from './island/sound'
import { useIsland } from './island/world'
import './game.css'

const Island = lazy(() => import('./island/Island'))

function Opening() {
  const [ref, visible] = useOnScreen<HTMLElement>()
  const [ready, setReady] = useState(false)
  const [audio, setAudio] = useState(false)
  const calm = useReducedMotion()
  const playing = useIsland((s) => s.playing)
  const setPlaying = useIsland((s) => s.setPlaying)
  const can3d = hasWebGL()

  useEffect(() => {
    document.documentElement.classList.toggle('playing', playing)
    if (playing) scrollTo(0, 0)
    return () => document.documentElement.classList.remove('playing')
  }, [playing])
  useEffect(() => () => setPlaying(false), [setPlaying])

  return (
    <section className="opening" id="top" ref={ref} data-ready={ready} data-playing={playing}>
      <img className="opening-poster" src={asset('img/island-colour.webp')} alt="" />
      {can3d && (
        <Suspense fallback={null}>
          <Island active={visible} still={calm && !playing} onReady={() => setReady(true)} />
        </Suspense>
      )}
      <div className="opening-copy" inert={playing}>
        <h1>
          Jaipreeth <br />
          Balla
        </h1>
        <div className="bubble">
          <p>
            Gameplay and systems engineer. I build enemy AI, procedural creatures and the tools behind them, in Unity and C#.
          </p>
        </div>
        <div className="opening-actions">
          {can3d && (
            <button type="button" className="btn btn-big" onClick={() => setPlaying(true)} disabled={!ready}>
              {ready ? 'Explore the island' : 'Drawing the island'}
            </button>
          )}
          <JumpLink to="isle" className="btn btn-big btn-plain">
            Read about my games
          </JumpLink>
        </div>
      </div>
      {can3d && (
        <button type="button" className="sound-toggle" aria-pressed={audio} onClick={() => setAudio(sound.toggle())}>
          Sound {audio ? 'on' : 'off'}
        </button>
      )}
      <Hud />
    </section>
  )
}

const [mentor, internship] = experience

function PathEntry({ when, role, org, text }: (typeof experience)[number]) {
  return (
    <li>
      <p className="path-when">{when}</p>
      <div>
        <h3>
          {role} at {org}
        </h3>
        <p>{text}</p>
      </div>
    </li>
  )
}

export default function GamePage() {
  return (
    <div className="game">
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

      <main>
        <Opening />

        <section className="page about" id="about" aria-labelledby="about-title">
          <div className="panel panel-story">
            <h2 id="about-title">I build games from the systems up</h2>
            <p>
              I am a computer science student in Hyderabad, graduating in 2027. Most of my time goes into the parts of a game you feel but never see: how a creature
              decides where you are, how a sound travels around a corner, why a hit lands with weight.
            </p>
            <p>
              I care about performance and tooling as much as play. I write non-allocating physics queries, drive designs from data, and build editor tools so that the
              next change is quick. I also have backend experience in Go, PostgreSQL and Redis for client-server work.
            </p>
          </div>
          <div className="panel panel-gate">
            <strong>96th</strong>
            <p>percentile in GATE CS 2026, the top 4% nationwide</p>
          </div>
          <div className="panel panel-dsa">
            <strong>350+</strong>
            <p>algorithm problems solved, with a peak LeetCode rating of 1716</p>
          </div>
          <div className="panel panel-mentor">
            <strong>400+</strong>
            <p>students mentored through code reviews and debugging</p>
          </div>
        </section>

        <section className="isle" id="isle" aria-labelledby="isle-title">
          <div className="isle-head">
            <span className="kana" lang="ja" aria-hidden="true">
              残響の島
            </span>
            <div>
              <h2 id="isle-title">Isle of Echoes</h2>
              <p className="isle-lead">
                A first-person survival-horror game in Unity 6, built as a personal project. You are hunted by creatures that listen, so every footstep is a decision.
              </p>
              <dl className="isle-facts">
                {isleFacts.map((f) => (
                  <div key={f.label}>
                    <dt>{f.label}</dt>
                    <dd>{f.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <CreatureLab />

          <ul className="systems">
            {isleSystems.map((s) => (
              <li key={s.name}>
                <h3>{s.name}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ul>
          <p className="isle-note">
            The island at the top of this page borrows the same rules: creatures hear with 2.2 times gain, hills block sound, and thunder hides your steps. The Unity
            repository is private, so <a href={`mailto:${profile.email}?subject=Isle of Echoes`}>email me</a> for a walkthrough of the code.
          </p>
        </section>

        <section className="games" id="games" aria-labelledby="games-title">
          <h2 id="games-title">Other games I have built</h2>
          <div className="strip">
            <article className="game-panel g-skyline">
              <div className="game-art">
                <MoonDemo />
              </div>
              <div className="game-text">
                <h3>Skyline Dash</h3>
                <p>
                  A 2D platformer in Unity, made by a team. My part was the health system and this health bar, five moons that wane a quarter at a time. I also added
                  respawning and fixed the camera at the start of level one.
                </p>
                <a href="https://github.com/AdepuPranav/Skyline-Dash">Source on GitHub</a>
              </div>
            </article>

            <article className="game-panel g-bird">
              <div className="game-art">
                <BirdPanel />
              </div>
              <div className="game-text">
                <h3>Flappy Bird</h3>
                <p>
                  A physics-based arcade game in Unity: Rigidbody movement, real-time collisions, a timed pipe spawner that cleans up after itself, and input that feels the same at any
                  frame rate.
                </p>
                <a href="https://github.com/Jaipreeth-B/Flappy-Bird">Source and Windows build</a>
              </div>
            </article>

            <article className="game-panel g-text">
              <div className="game-text">
                <h3>Text-based adventure</h3>
                <p>
                  Written in Java with Swing, using inheritance and polymorphism for its monsters and weapons. This is a port with the same rooms and the same odds.
                  Excalibur is a 5% find.
                </p>
                <a href="https://github.com/Jaipreeth-B/Text-Based-Adventure-Game">Java source on GitHub</a>
              </div>
              <TextAdventure />
            </article>

            <article className="game-panel g-ttt">
              <TicTacToe />
              <div className="game-text">
                <h3>Tic-tac-toe</h3>
                <p>Where it started, in first year: C, one array for the board, and a win check. This version adds an opponent.</p>
              </div>
            </article>
          </div>
        </section>

        <section className="loadout" aria-labelledby="skills-title">
          <h2 id="skills-title">What I work with</h2>
          <dl>
            {gameSkills.map((s) => (
              <div key={s.group}>
                <dt>{s.group}</dt>
                <dd>{s.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="path" id="path" aria-labelledby="path-title">
          <h2 id="path-title">The path so far</h2>
          <ol>
            <PathEntry {...mentor} />
            <li>
              <p className="path-when">2026</p>
              <div>
                <h3>GATE CS, 96th percentile</h3>
                <p>The national graduate aptitude test in computer science. I placed in the top 4% of candidates.</p>
              </div>
            </li>
            <PathEntry {...internship} />
            <li>
              <p className="path-when">{education.years}</p>
              <div>
                <h3>{education.degree}</h3>
                <p>
                  {education.school}, {education.place}. CGPA {education.cgpa}. Coursework in operating systems, computer networks, databases, algorithms, OOP and linear
                  algebra.
                </p>
              </div>
            </li>
            <li>
              <p className="path-when">Certificates</p>
              <div>
                <p>{certifications.join('. ')}.</p>
              </div>
            </li>
          </ol>
        </section>
      </main>

      <footer className="ending" id="contact">
        <div>
          <h2>Looking for a gameplay programmer?</h2>
          <p>I would like to work on gameplay, AI or tools. Email is the best way to reach me.</p>
          <a className="ending-mail" href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
          <ul>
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
        </div>
        <p className="tbc">
          <span lang="ja" aria-hidden="true">
            つづく
          </span>
          To be continued
        </p>
      </footer>
    </div>
  )
}
