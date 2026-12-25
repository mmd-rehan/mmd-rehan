import { readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const code = readFileSync('public/cookie-notice.js', 'utf8')
const KEY = 'mmd-rehan.cookies'

/** Runs the notice as if the page were opened on that host. */
const open = (hostname = 'mmd-rehan.com') => new Function('location', code)({ hostname })
const notice = () => document.querySelector('section.cookies')
const tag = () => document.querySelector('script[src*="clarity.ms"]')
const ok = () => notice().querySelector('button').click()

beforeEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  document.head.innerHTML = document.body.innerHTML = ''
  document.documentElement.removeAttribute('style')
  delete window.clarity
})

describe('cookie notice', () => {
  it('asks first and loads nothing until OK', () => {
    open()
    expect(notice()).toBeTruthy()
    expect(tag()).toBeNull()
    expect(localStorage.getItem(KEY)).toBeNull()
  })
  it('on OK, remembers it, goes away and starts Clarity without ad cookies', () => {
    open()
    ok()
    expect(notice()).toBeNull()
    expect(document.documentElement.style.getPropertyValue('--notice')).toBe('')
    expect(localStorage.getItem(KEY)).toBe('ok')
    expect(tag().src).toBe('https://www.clarity.ms/tag/yx2umwiuvl')
    const { q } = window.clarity
    expect([...q[0]]).toEqual(['consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' }])
  })
  it('does not ask again after OK', () => {
    localStorage.setItem(KEY, 'ok')
    open('www.mmd-rehan.com')
    expect(notice()).toBeNull()
    expect(tag()).toBeTruthy()
  })
  it.each(['localhost', 'preview.vercel.app', 'mmd-rehan.com.example.org'])('never loads Clarity on %s', host => {
    open(host)
    ok()
    expect(tag()).toBeNull()
  })
  it('still closes when the browser blocks storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    open()
    ok()
    expect(notice()).toBeNull()
    expect(tag()).toBeTruthy()
  })
  it('is on every page, and no page loads Clarity by itself', () => {
    for (const page of ['index.html', 'web-app-development-dubai.html', 'cookies.html', '404.html']) {
      const html = readFileSync(page, 'utf8')
      expect(html).toMatch(/<body[^>]*>\s*<script src="\/cookie-notice\.js">/)
      expect(html).not.toContain('clarity.ms/tag')
    }
  })
  it('blocks the image request that sets Microsoft ad cookies', () => {
    const all = JSON.parse(readFileSync('vercel.json', 'utf8')).headers.find(h => h.source === '/(.*)').headers
    expect(all.find(h => h.key === 'Content-Security-Policy').value).toBe("img-src 'self' data: blob:")
  })
})
