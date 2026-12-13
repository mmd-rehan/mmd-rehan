import { renderToString } from 'react-dom/server'
import { HeroSection } from './hero/HeroSection'

/** Rendered at build time so crawlers, link previews and the first paint get the real hero
 *  (heading, links, resting portrait) instead of an empty div. The portrait engine only
 *  starts in an effect, so nothing here touches window. */
export function render() {
  return renderToString(<HeroSection />)
}
