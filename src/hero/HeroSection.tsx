import { ContactButton } from './ContactButton'
import { LivingPortrait } from './LivingPortrait'

export function HeroSection() {
  return (
    <section className="lp-hero" id="title" aria-label="Introduction">
      <h1 className="lp-heading">
        <span>Hi, I&rsquo;m</span> <span>Rehan</span>
      </h1>

      <div className="lp-bottom">
        <p className="lp-line">
          Software engineer in Dubai. I have built systems for airlines, clinics, shipping and
          300,000 bitcoin miners.
        </p>
        <ContactButton href="#credits" label="Start a project" />
      </div>

      <LivingPortrait />
    </section>
  )
}
