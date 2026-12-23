import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import Gate from './gate/Gate'
import { Navigate, pushRoute, readRoute, type Route } from './shared/route'

const loaders = {
  game: () => import('./game/GamePage'),
  software: () => import('./software/SoftwarePage'),
}
const GamePage = lazy(loaders.game)
const SoftwarePage = lazy(loaders.software)

const titles: Record<Route, string> = {
  gate: 'Jaipreeth Balla',
  game: 'Jaipreeth Balla, gameplay and systems engineer',
  software: 'Jaipreeth Balla, software engineer',
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute)
  const [slash, setSlash] = useState<{ to: Route; phase: 'start' | 'in' | 'out' } | null>(null)
  const current = useRef(route)
  const busy = useRef(false)

  const show = useCallback(async (to: Route) => {
    if (busy.current || to === current.current) return
    busy.current = true
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const ready = to === 'gate' ? Promise.resolve() : loaders[to]()
    if (!calm) {
      setSlash({ to, phase: 'start' })
      await wait(30)
      setSlash({ to, phase: 'in' })
      await wait(660)
    }
    try {
      await ready
    } catch {
      // A deploy replaced the chunk. A full load fetches the new one.
      location.reload()
      return
    }
    current.current = to
    setRoute(to)
    scrollTo(0, 0)
    if (!calm) {
      await wait(90)
      setSlash({ to, phase: 'out' })
      await wait(720)
      setSlash(null)
    }
    busy.current = false
    if (readRoute() !== current.current) void show(readRoute())
  }, [])

  const go = useCallback(
    (to: Route) => {
      if (busy.current || to === current.current) return
      pushRoute(to)
      void show(to)
    },
    [show],
  )

  useEffect(() => {
    const sync = () => void show(readRoute())
    addEventListener('popstate', sync)
    return () => removeEventListener('popstate', sync)
  }, [show])

  useEffect(() => {
    document.title = titles[route]
    document.documentElement.dataset.world = route
  }, [route])

  return (
    <Navigate value={go}>
      <Suspense fallback={<div className="page-wait" />}>
        {route === 'gate' && <Gate />}
        {route === 'game' && <GamePage />}
        {route === 'software' && <SoftwarePage />}
      </Suspense>
      {slash && (
        <div className="slash" data-to={slash.to} data-phase={slash.phase} aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
      )}
    </Navigate>
  )
}
