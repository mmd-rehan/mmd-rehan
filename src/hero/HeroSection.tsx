import { ContactButton } from './ContactButton'
import { FadeIn } from './FadeIn'
import { LivingPortrait } from './LivingPortrait'

export function HeroSection() {
  return (
    <section className="lp-hero" id="title" data-reel="Title sequence" data-year="2026" aria-label="Introduction">
      <div className="lp-heading-clip">
        <FadeIn as="h1" className="hero-heading lp-heading" delay={0.15} y={40}>
          Hi, I&rsquo;m Rehan
        </FadeIn>
      </div>

      <div className="lp-bottom">
        <FadeIn as="p" className="lp-line" delay={0.35} y={20}>
          a software engineer building web and mobile products
        </FadeIn>
        <FadeIn delay={0.5} y={20}>
          <ContactButton href="#credits" />
        </FadeIn>
      </div>

      <LivingPortrait />
    </section>
  )
}
