import { useEffect, useRef } from 'react'
import { FadeIn } from './FadeIn'
import { pictureUrl, startLivingPortrait } from './portraitEngine'

/**
 * The interactive head. The server renders the resting picture so the hero is never empty;
 * the engine starts only in the browser, inside the effect, and the cleanup undoes all of it
 * (animation frame, listeners, observers, textures, buffers), so StrictMode and HMR are safe.
 */
export function LivingPortrait() {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fallbackRef = useRef<HTMLImageElement>(null)
  const flyRef = useRef<SVGSVGElement>(null)
  const handRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const wrap = wrapRef.current, canvas = canvasRef.current, fallback = fallbackRef.current
    const fly = flyRef.current, hand = handRef.current
    if (!wrap || !canvas || !fallback || !fly || !hand) return
    return startLivingPortrait({ wrap, canvas, fallback, fly, hand })
  }, [])

  return (
    <div className="hero-portrait-wrap" ref={wrapRef}>
      <FadeIn className="hero-portrait-inner" delay={0.6} y={30}>
        {/* the same picture the engine starts from, at the same size it will load */}
        <picture>
          <source media="(max-width: 759px)" srcSet={pictureUrl('rest', 640)} />
          <img
            ref={fallbackRef}
            className="face-fallback"
            src={pictureUrl('rest', 1024)}
            width={1024}
            height={1024}
            alt="Illustrated portrait of Muhammad Rehan"
            {...{ fetchpriority: 'high' }}
            draggable={false}
          />
        </picture>
        <canvas className="face-gl" ref={canvasRef} aria-hidden="true" />
        <div className="face-props" aria-hidden="true">
          <svg className="face-fly" ref={flyRef} viewBox="0 0 32 32">
            <path className="wing" d="M15 15C12 9.500 4.500 8.500 2 13c2.500 4.500 10 4.500 13 2z" />
            <path className="wing r" d="M17 15c3-5.500 10.500-6.500 13-2-2.500 4.500-10 4.500-13 2z" />
            <ellipse cx="16" cy="19.500" rx="4" ry="6.500" />
            <circle cx="16" cy="11.500" r="3.300" />
          </svg>
          <svg className="face-hand" ref={handRef} viewBox="0 0 32 32">
            <path className="open" d="M10.500 16.500V8.200a1.800 1.800 0 0 1 3.600 0V14v-8a1.800 1.800 0 0 1 3.600 0V14 7a1.800 1.800 0 0 1 3.600 0v8-5a1.800 1.800 0 0 1 3.600 0v10.500c0 5-3.400 8.500-8.400 8.500-3.600 0-5.700-1.600-7.600-4.600l-3.500-5.600c-.6-1 .1-2.200 1.200-2.400 1-.2 1.900.2 2.600 1z" />
            <path className="grab" d="M10.500 17v-3.300a1.800 1.800 0 0 1 3.600 0V14v-1.800a1.800 1.800 0 0 1 3.600 0V14v-1.300a1.800 1.800 0 0 1 3.600 0V14v-.3a1.800 1.800 0 0 1 3.600 0v6.800c0 5-3.400 8.500-8.400 8.500-3.600 0-5.700-1.600-7.600-4.600l-2.300-3.700c-.6-1 .1-2.200 1.200-2.400 1-.2 1.900.2 2.700 1z" />
          </svg>
        </div>
      </FadeIn>
    </div>
  )
}
