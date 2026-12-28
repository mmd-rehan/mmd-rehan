// @vitest-environment jsdom
import { expect, it } from 'vitest'
import { showCount } from './dom'

it('keeps the same slots while the number changes, even when it loses a digit', () => {
  const el = document.createElement('b')
  el.textContent = '300,000'
  showCount(el, 300000, 300000)
  const slots = [...el.children]
  expect(slots).toHaveLength(7)
  for (const [n, shown] of [[298111, '298,111'], [99999, ' 99,999'], [0, '      0']] as const) {
    showCount(el, n, 300000)
    expect([...el.children]).toEqual(slots)
    expect(el.textContent).toBe(shown)
    expect(el.getAttribute('aria-label')).toBe(shown.trim())
  }
})
