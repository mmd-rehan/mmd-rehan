import React from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { HeroSection } from './hero/HeroSection'
import './hero/hero.css'

// index.html is the static cinematic page; only its hero is React. The build prerenders the
// hero into #hero-root (scripts/prerender.mjs), so in production this hydrates that markup.
const container = document.getElementById('hero-root')!
const app = (
  <React.StrictMode>
    <HeroSection />
  </React.StrictMode>
)

if (container.hasChildNodes()) hydrateRoot(container, app)
else createRoot(container).render(app)
