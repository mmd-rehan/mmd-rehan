import React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { HeroSection } from './hero/HeroSection'
import { startHome } from './home'

// index.html is a static page and only its hero is React. The build prerenders the hero into
// #hero-root (scripts/prerender.mjs), so in production this hydrates that markup. The working
// demos below it are plain modules that attach to the static markup.
const container = document.getElementById('hero-root')!
const app = (
  <React.StrictMode>
    <HeroSection />
  </React.StrictMode>
)

if (container.hasChildNodes()) hydrateRoot(container, app)
else createRoot(container).render(app)

startHome()
