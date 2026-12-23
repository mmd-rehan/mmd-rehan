/** Replans a port call when the ship is late. Hours count from midnight on day one. */
export interface Job { id: string; name: string; start: number; hours: number; reason?: 'berth' | 'customs' }

export const ETA = 8
/** Another ship has the berth, and customs keeps office hours. Late arrivals run into both. */
export const BERTH_BUSY: [number, number] = [20, 26]
export const CUSTOMS: [number, number] = [8, 18]

const fmt = (h: number) => `${String(Math.floor(h) % 24).padStart(2, '0')}:${h % 1 ? '30' : '00'}`
export const clock = (h: number) => `${fmt(h)}${h >= 24 ? ' the next day' : ''}`

export function planCall(delay: number): Job[] {
  const jobs: Job[] = []
  const add = (id: string, name: string, start: number, hours: number, reason?: Job['reason']) => { jobs.push({ id, name, start, hours, reason }); return start + hours }

  add('arrive', 'Ship arrives', ETA + delay, 1)
  // alongside two hours after arriving, unless the seven hours she needs run into the other ship's slot
  const ready = ETA + delay + 2
  const berthAt = ready + 7 > BERTH_BUSY[0] && ready < BERTH_BUSY[1] ? BERTH_BUSY[1] : ready
  add('pilot', 'Pilot and tugs', berthAt - 1, 1, berthAt > ready ? 'berth' : undefined)
  const h = berthAt % 24, day = berthAt - h
  const opens = h < CUSTOMS[0] ? day + CUSTOMS[0] : h >= CUSTOMS[1] ? day + 24 + CUSTOMS[0] : berthAt
  const cleared = add('customs', 'Customs', opens, 1, opens > berthAt ? 'customs' : undefined)
  const unloaded = add('unload', 'Unload', cleared, 5)
  add('crew', 'Crew change', berthAt + 1, 2)
  add('sail', 'Ship sails', unloaded, 1)
  return jobs
}

export const sails = (jobs: Job[]) => jobs.find(j => j.id === 'sail')!.start
export const moved = (jobs: Job[], original: Job[]) => jobs.filter((j, i) => j.start !== original[i].start).length
