/** Small helpers shared by the working demos. */
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function byId<T extends Element = HTMLElement>(id: string): T {
  const el = document.getElementById(id)
  if (!el) throw new Error(`#${id} is missing from index.html`)
  return el as unknown as T
}

export const num = (n: number) => n.toLocaleString('en-US')

/**
 * Writes a changing number into el with every character in its own fixed-width slot (.slots in
 * home.css). Kanit has no equal-width figures, so as plain text the number would grow and shrink on
 * every change and push whatever stands beside it. `widest` is the largest value it will ever show.
 */
export function showCount(el: HTMLElement, n: number, widest: number) {
  const text = num(n)
  if (el.getAttribute('aria-label') === text) return
  const chars = text.padStart(num(widest).length)
  if (el.childElementCount !== chars.length) {
    el.classList.add('slots')
    el.setAttribute('role', 'img')   // read out as one number, not digit by digit
    el.replaceChildren(...Array.from(chars, () => document.createElement('span')))
  }
  el.setAttribute('aria-label', text)
  Array.from(chars).forEach((c, i) => {
    const slot = el.children[i]
    if (slot.textContent !== c) slot.textContent = c
  })
}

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
