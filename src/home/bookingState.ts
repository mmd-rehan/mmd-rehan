/** A booking that survives losing the connection. The page keeps the traveller's intent, the
 *  "server" keeps the truth, and every request carries a key so a repeat is never a second charge. */
export type Request =
  | { key: string; kind: 'seat'; seat: string }
  | { key: string; kind: 'extras'; extras: string[] }
  | { key: string; kind: 'pay'; amount: number }

export interface Booking {
  online: boolean
  seat: string | null
  extras: string[]
  presses: number                 // how many times Pay was pressed
  queue: Request[]                // sent by the traveller, not yet confirmed
  server: { seat: string | null; extras: string[]; charges: Record<string, number> }
}

export const FARE = 640
export const EXTRAS: Record<string, { name: string; price: number }> = {
  bag: { name: 'Extra bag', price: 95 },
  meal: { name: 'Hot meal', price: 45 },
  lounge: { name: 'Lounge', price: 160 },
}

export const newBooking = (): Booking => ({
  online: true, seat: null, extras: [], presses: 0, queue: [], server: { seat: null, extras: [], charges: {} },
})

export const total = (extras: string[]) => FARE + extras.reduce((s, x) => s + EXTRAS[x].price, 0)
export const charged = (b: Booking) => Object.values(b.server.charges)
export const paid = (b: Booking) => charged(b).length > 0

function apply(server: Booking['server'], r: Request): Booking['server'] {
  if (r.kind === 'seat') return { ...server, seat: r.seat }
  if (r.kind === 'extras') return { ...server, extras: r.extras }
  return { ...server, charges: { ...server.charges, [r.key]: r.amount } }
}

/** Later requests with the same key replace the waiting one instead of joining the line. */
function send(b: Booking, r: Request): Booking {
  if (b.online) return { ...b, server: apply(b.server, r) }
  return { ...b, queue: [...b.queue.filter(q => q.key !== r.key), r] }
}

const locked = (b: Booking) => paid(b) || b.queue.some(q => q.kind === 'pay')

export const pickSeat = (b: Booking, seat: string) => (locked(b) ? b : send({ ...b, seat }, { key: 'seat', kind: 'seat', seat }))
export const setExtras = (b: Booking, extras: string[]) => (locked(b) ? b : send({ ...b, extras }, { key: 'extras', kind: 'extras', extras }))
export function pay(b: Booking): Booking {
  if (!b.seat || paid(b)) return b
  return send({ ...b, presses: b.presses + 1 }, { key: 'pay-1', kind: 'pay', amount: total(b.extras) })
}
export const setOnline = (b: Booking, online: boolean): Booking =>
  online ? { ...b, online, queue: [], server: b.queue.reduce(apply, b.server) } : { ...b, online }
