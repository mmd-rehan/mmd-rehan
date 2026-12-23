// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { render } from '../entry-server'

describe('hero server render', () => {
  const html = render()

  it('renders without window (the engine only starts in an effect)', () => {
    expect(typeof window).toBe('undefined')
    expect(html.length).toBeGreaterThan(500)
  })

  it('has exactly one h1, with the greeting', () => {
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(html.match(/<h1[^>]*>(.*?)<\/h1>/)![1].replace(/<[^>]+>/g, '')).toBe('Hi, I’m Rehan')
  })

  it('has no navbar of its own (the page header covers navigation)', () => {
    expect(html).not.toContain('<nav')
  })

  it('ships the resting picture as the fallback and the contact button', () => {
    expect(html).toContain('src="/portrait/1024/rest.webp"')
    expect(html).toContain('srcSet="/portrait/640/rest.webp"')
    expect(html).toMatch(/class="contact-btn" href="#credits">Start a project<\/a>/)
  })
})
