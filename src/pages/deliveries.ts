/** The spreadsheet from the service page, and what it takes to trust it. */
export interface Row { customer: string; date: string; area: string; driver: string; status: string }
export interface Job { id: number; customer: string; day: number | null; area: string; driver: string | null; problem: 'duplicate' | 'date' | 'driver' | null }

export const SHEET: Row[] = [
  { customer: 'Al Noor Clinic', date: '24/12', area: 'Al Quoz', driver: 'Imran', status: 'ok' },
  { customer: 'al noor clinic ', date: '24-Dec', area: 'Al Quoz', driver: 'imran', status: '' },
  { customer: 'Marina Cafe', date: 'Dec 24th', area: 'Marina', driver: 'Bilal', status: 'done??' },
  { customer: 'PALM DENTAL', date: '', area: 'JLT', driver: 'Bilal', status: 'ask Sara' },
  { customer: 'Souk Textiles', date: '25/12/26', area: 'Deira', driver: 'Imran', status: 'ok' },
  { customer: 'Creek motors', date: '25 dec', area: 'Al Garhoud', driver: '', status: 'who??' },
]

const title = (s: string) => s.trim().toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase())
/** Every row is in December, so the day is the first number in whatever was typed. */
export const dayOf = (s: string) => { const m = s.match(/\d{1,2}/); return m ? Number(m[0]) : null }

export function clean(rows: Row[]): Job[] {
  const seen = new Set<string>()
  return rows.map((r, id) => {
    const customer = title(r.customer), day = dayOf(r.date), driver = title(r.driver) || null
    const key = `${customer}|${day}`, twice = seen.has(key)
    seen.add(key)
    return { id, customer, day, area: r.area, driver, problem: twice ? 'duplicate' : day === null ? 'date' : driver === null ? 'driver' : null }
  })
}

export function fix(jobs: Job[], id: number): Job[] {
  return jobs.flatMap(j => {
    if (j.id !== id || !j.problem) return [j]
    if (j.problem === 'duplicate') return []
    return [{ ...j, day: j.day ?? 25, driver: j.driver ?? 'Bilal', problem: null }]
  })
}
