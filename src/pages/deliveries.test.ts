import { describe, expect, it } from 'vitest'
import { clean, dayOf, fix, SHEET } from './deliveries'

describe('deliveries', () => {
  it('reads every way the date was typed', () => {
    expect(['24/12', '24-Dec', 'Dec 24th', '25/12/26', '25 dec', ''].map(dayOf)).toEqual([24, 24, 24, 25, 25, null])
  })
  it('finds the three problems, and fixing them leaves five complete jobs', () => {
    let jobs = clean(SHEET)
    expect(jobs.filter(j => j.problem).map(j => j.problem)).toEqual(['duplicate', 'date', 'driver'])
    for (const j of jobs) jobs = fix(jobs, j.id)
    expect(jobs).toHaveLength(5)
    expect(jobs.every(j => j.day && j.driver && !j.problem)).toBe(true)
  })
})
