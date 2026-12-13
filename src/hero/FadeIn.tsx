import { createElement, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'

type Tag = 'div' | 'p' | 'h1' | 'h2' | 'nav' | 'span'

interface FadeInProps {
  as?: Tag
  delay?: number
  duration?: number
  x?: number
  y?: number
  className?: string
  children?: ReactNode
  [attr: `aria-${string}`]: string | undefined
}

/**
 * Fades and slides its content in, in plain CSS (see .lp-fade in hero.css): the spec's
 * Framer Motion wrapper, without the dependency. The page's opening slate adds body.rolling;
 * elements already in view play then, and anything mounted below the fold waits until it
 * scrolls within 50px of the viewport.
 */
export function FadeIn({ as = 'div', delay = 0, duration = 0.7, x = 0, y = 30, className, children, ...rest }: FadeInProps) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || el.getBoundingClientRect().top < innerHeight + 50) return
    el.setAttribute('data-wait', '')
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        el.removeAttribute('data-wait')
        io.disconnect()
      },
      { rootMargin: '50px', threshold: 0 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const style = {
    '--fd': `${delay}s`,
    '--fdur': `${duration}s`,
    '--fx': `${x}px`,
    '--fy': `${y}px`,
  } as CSSProperties

  return createElement(as, { ref, className: className ? `lp-fade ${className}` : 'lp-fade', style, ...rest }, children)
}
