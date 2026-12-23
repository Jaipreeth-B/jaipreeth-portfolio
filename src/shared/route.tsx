import { createContext, useContext, type AnchorHTMLAttributes, type MouseEvent } from 'react'

export type Route = 'gate' | 'game' | 'software'

/** Paths on the real site. Hashes when served from a subfolder, where paths would 404. */
const useHash = import.meta.env.BASE_URL !== '/'

export function readRoute(): Route {
  const name = useHash ? location.hash.slice(1) : location.pathname.replace(/^\/|\/$/g, '')
  return name === 'game' || name === 'software' ? name : 'gate'
}

export const hrefFor = (route: Route) => (useHash ? `#${route}` : route === 'gate' ? '/' : `/${route}`)

export function pushRoute(route: Route) {
  if (useHash) location.hash = route
  else history.pushState(null, '', hrefFor(route))
}

export const Navigate = createContext<(route: Route) => void>(() => {})

export function RouteLink({ to, onClick, ...rest }: { to: Route } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const go = useContext(Navigate)
  return (
    <a
      {...rest}
      href={hrefFor(to)}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e)
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return
        e.preventDefault()
        go(to)
      }}
    />
  )
}

/** In-page jump. The hash may already be in use for routing, so it scrolls directly. */
export function jumpTo(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' })
  el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
}

export function JumpLink({ to, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...rest}
      href={`#${to}`}
      onClick={(e) => {
        e.preventDefault()
        rest.onClick?.(e)
        jumpTo(to)
      }}
    />
  )
}
