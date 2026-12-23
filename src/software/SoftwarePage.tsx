import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { asset, certifications, education, profile } from '../data/profile'
import { experience } from '../data/experience'
import { otherWork, projects, softwareSkills } from '../data/software'
import { hasWebGL, useOnScreen, useReducedMotion } from '../shared/hooks'
import { JumpLink, RouteLink } from '../shared/route'
import './software.css'

const DotField = lazy(() => import('./DotField'))

/** Which formation the dots should hold, from the step nearest the middle of the screen. */
function useStage(container: React.RefObject<HTMLElement | null>) {
  const stage = useRef(0)
  useEffect(() => {
    const el = container.current
    if (!el) return
    const update = () => {
      const steps = [...el.querySelectorAll<HTMLElement>('[data-step]')]
      const mid = innerHeight / 2
      const centers = steps.map((s) => {
        const r = s.getBoundingClientRect()
        return r.top + r.height / 2
      })
      let i = centers.findIndex((c) => c > mid)
      if (i === -1) i = centers.length
      if (i === 0) stage.current = 0
      else if (i === centers.length) stage.current = centers.length - 1
      else {
        const t = (mid - centers[i - 1]) / (centers[i] - centers[i - 1])
        const x = Math.min(1, Math.max(0, (t - 0.28) / 0.44))
        stage.current = i - 1 + x * x * (3 - 2 * x)
      }
    }
    update()
    addEventListener('scroll', update, { passive: true })
    addEventListener('resize', update)
    return () => {
      removeEventListener('scroll', update)
      removeEventListener('resize', update)
    }
  }, [container])
  return stage
}

export default function SoftwarePage() {
  const calm = useReducedMotion()
  const story = useRef<HTMLDivElement>(null)
  const counter = useRef<HTMLElement>(null)
  const stage = useStage(story)
  const [visibleRef, visible] = useOnScreen<HTMLDivElement>()
  const [ready, setReady] = useState(false)
  const can3d = hasWebGL()

  return (
    <div className="soft">
      <header className="soft-nav">
        <JumpLink to="top" className="soft-logo">
          Jaipreeth Balla
        </JumpLink>
        <nav aria-label="Sections">
          <JumpLink to="calenai">Projects</JumpLink>
          <JumpLink to="experience">Experience</JumpLink>
          <JumpLink to="skills">Skills</JumpLink>
          <JumpLink to="contact">Contact</JumpLink>
        </nav>
        <a href={profile.resume.software} className="soft-resume">
          Résumé
        </a>
        <RouteLink to="game" className="soft-switch">
          Game side
        </RouteLink>
      </header>

      <main>
        <div className="story" ref={story}>
          <div className="stage" ref={visibleRef} data-ready={ready} aria-hidden="true">
            {can3d ? (
              <Suspense fallback={null}>
                <DotField stage={stage} counter={counter} calm={calm} active={visible} onReady={() => setReady(true)} />
              </Suspense>
            ) : (
              <img src={asset('img/dots-blue.webp')} alt="" />
            )}
          </div>

          <section className="step intro" id="top" data-step>
            <div>
              <h1>Jaipreeth Balla builds backends that stay correct under load</h1>
              <p className="intro-lead">
                Software engineer in Hyderabad, graduating in 2027. I work on Go APIs, job queues, multi-agent systems and real-time control software.
              </p>
              <div className="soft-actions">
                <JumpLink to="calenai" className="soft-btn">
                  See the projects
                </JumpLink>
                <a className="soft-btn soft-btn-plain" href={`mailto:${profile.email}`}>
                  Email me
                </a>
              </div>
            </div>
            <p className="replay">
              Each dot is one request from the load test of my calendar API, replayed at its peak rate of 179.6 a second.{' '}
              <span>
                <b ref={counter}>0</b> of 20,000 served, 0 server errors.
              </span>
            </p>
          </section>

          {projects.map((p) => (
            <section className="step" id={p.id} key={p.id} data-step aria-labelledby={`${p.id}-title`}>
              <p className="step-caption">{p.caption}</p>
              <article>
                <p className="step-kind">{p.kind}</p>
                <h2 id={`${p.id}-title`}>{p.name}</h2>
                <p className="step-summary">{p.summary}</p>
                {p.figures.length > 0 && (
                  <dl className="figures">
                    {p.figures.map((f) => (
                      <div key={f.label}>
                        <dt>{f.label}</dt>
                        <dd>{f.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <ul className="step-points">
                  {p.points.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <p className="step-stack">{p.stack.join(', ')}</p>
                <p className="step-links">
                  {p.links.map((l) => (
                    <a key={l.href} href={l.href}>
                      {l.label}
                    </a>
                  ))}
                </p>
              </article>
            </section>
          ))}

          <section className="step" id="gate" data-step aria-labelledby="gate-title">
            <p className="step-caption">The blue tail is the top 4%. The curve is an illustration, not GATE’s own score data.</p>
            <article>
              <p className="step-kind">Problem solving</p>
              <h2 id="gate-title">96th percentile in GATE CS 2026</h2>
              <p className="step-summary">
                That is the top 4% of candidates in India’s national graduate exam for computer science. I practise the same fundamentals in LeetCode and CodeChef contests.
              </p>
              <dl className="figures">
                <div>
                  <dt>LeetCode peak rating</dt>
                  <dd>1716</dd>
                </div>
                <div>
                  <dt>CodeChef peak rating</dt>
                  <dd>1453</dd>
                </div>
                <div>
                  <dt>problems solved</dt>
                  <dd>350+</dd>
                </div>
              </dl>
              <p className="step-links">
                <a href={profile.codingStats}>Coding stats</a>
                <a href={profile.dsaRepo}>Solutions on GitHub</a>
              </p>
            </article>
          </section>
        </div>

        <section className="soft-band more" aria-labelledby="more-title">
          <h2 id="more-title">More work</h2>
          <ul>
            {otherWork.map((w) => (
              <li key={w.name}>
                <a href={w.href}>
                  <h3>{w.name}</h3>
                  <p>{w.text}</p>
                  <p className="more-stack">{w.stack}</p>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="soft-band exp" id="experience" aria-labelledby="exp-title">
          <div className="exp-photo">
            <img src={asset('img/jaipreeth.webp')} width="720" height="900" alt="Portrait of Jaipreeth Balla" loading="lazy" />
          </div>
          <div>
            <h2 id="exp-title">Experience and education</h2>
            <ol>
              {experience.map((e) => (
                <li key={e.org}>
                  <h3>
                    {e.role} at {e.org}
                  </h3>
                  <p className="exp-when">
                    {e.when}, {e.place}
                  </p>
                  <p>{e.text}</p>
                </li>
              ))}
              <li>
                <h3>{education.degree}</h3>
                <p className="exp-when">
                  {education.years}, CGPA {education.cgpa}
                </p>
                <p>
                  {education.school}, {education.place}. {education.affiliation}. Coursework in operating systems, databases, computer networks, data structures and
                  algorithms, and OOP.
                </p>
              </li>
              <li>
                <h3>Certificates</h3>
                <p>{certifications.join('. ')}.</p>
              </li>
            </ol>
          </div>
        </section>

        <section className="soft-band skills" id="skills" aria-labelledby="skills-title">
          <h2 id="skills-title">Skills</h2>
          <dl>
            {softwareSkills.map((s) => (
              <div key={s.group}>
                <dt>{s.group}</dt>
                <dd>{s.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </section>
      </main>

      <footer className="soft-contact" id="contact">
        <h2>I am looking for a software engineering role</h2>
        <a className="soft-mail" href={`mailto:${profile.email}`}>
          {profile.email}
        </a>
        <ul>
          <li>
            <a href={profile.phoneHref}>{profile.phone}</a>
          </li>
          <li>
            <a href={profile.resume.software}>Résumé (PDF)</a>
          </li>
          <li>
            <a href={profile.github}>GitHub</a>
          </li>
          <li>
            <a href={profile.linkedin}>LinkedIn</a>
          </li>
          <li>
            <RouteLink to="game">Game development side</RouteLink>
          </li>
        </ul>
      </footer>
    </div>
  )
}
