import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react'

export function useMedia(query: string) {
  return useSyncExternalStore(
    (notify) => {
      const m = matchMedia(query)
      m.addEventListener('change', notify)
      return () => m.removeEventListener('change', notify)
    },
    () => matchMedia(query).matches,
  )
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)')

/** True while the element is on screen. Used to stop rendering 3D nobody can see. */
export function useOnScreen<T extends Element>(margin = '0px') {
  const ref = useRef<T>(null)
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    if (!ref.current) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: margin })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [margin])
  return [ref, visible] as const
}

let webgl: boolean | null = null
export function hasWebGL() {
  if (webgl === null) {
    const gl = document.createElement('canvas').getContext('webgl2')
    webgl = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return webgl
}

/**
 * Scroll position measured in [data-step] sections: 2 means the third one is in
 * the middle of the screen, 2.5 is halfway to the next. Holds near whole numbers.
 */
export function useSteps(container: RefObject<HTMLElement | null>, onChange: (value: number) => void) {
  const report = useRef(onChange)
  report.current = onChange
  useEffect(() => {
    const el = container.current
    if (!el) return
    const update = () => {
      const steps = [...el.querySelectorAll<HTMLElement>('[data-step]')].map((s) => s.getBoundingClientRect())
      const mid = innerHeight / 2
      // Between two sections the change happens as their shared edge crosses the screen.
      let value = 0
      for (let i = 1; i < steps.length; i++) {
        const t = Math.min(1, Math.max(0, (mid * 1.7 - steps[i].top) / (mid * 1.2)))
        value += t * t * (3 - 2 * t)
      }
      report.current(value)
    }
    update()
    addEventListener('scroll', update, { passive: true })
    addEventListener('resize', update)
    return () => {
      removeEventListener('scroll', update)
      removeEventListener('resize', update)
    }
  }, [container])
}
