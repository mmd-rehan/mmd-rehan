/** Small helpers shared by the working demos. */
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function byId<T extends Element = HTMLElement>(id: string): T {
  const el = document.getElementById(id)
  if (!el) throw new Error(`#${id} is missing from index.html`)
  return el as unknown as T
}

export const num = (n: number) => n.toLocaleString('en-US')

/** Runs fn once, the first time el is on screen. */
export function whenSeen(el: Element, fn: () => void, threshold = 0.35) {
  const io = new IntersectionObserver(
    es => {
      if (!es.some(e => e.isIntersecting)) return
      io.disconnect()
      fn()
    },
    { threshold },
  )
  io.observe(el)
}
