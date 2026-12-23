import { byId } from './dom'
import { charged, newBooking, paid, pay, pickSeat, setExtras, setOnline, total, type Booking } from './bookingState'

const ROWS = 14
const TAKEN = new Set('1A 1C 2F 3B 3D 4A 5E 5F 6C 7A 7B 8D 9F 9C 10B 11A 11E 12D 12F 13C 14B 14E'.split(' '))

export function startBooking() {
  const cabin = byId('cabin'), live = byId('booking-status'), payBtn = byId<HTMLButtonElement>('pay')
  const cable = byId<HTMLInputElement>('cable'), again = byId<HTMLButtonElement>('book-again')
  const extras = [...document.querySelectorAll<HTMLInputElement>('input[name=extra]')]
  let b: Booking = newBooking()

  cabin.innerHTML = Array.from({ length: ROWS }, (_, r) => {
    const seats = ['A', 'B', 'C', 'D', 'E', 'F'].map(l => {
      const id = `${r + 1}${l}`, taken = TAKEN.has(id)
      return `<label class="seat"><input type="radio" name="seat" value="${id}"${taken ? ' disabled' : ''}><span>${id}</span></label>`
    })
    return `<div class="cabin-row">${seats.slice(0, 3).join('')}<i aria-hidden="true">${r + 1}</i>${seats.slice(3).join('')}</div>`
  }).join('')
  const seats = [...cabin.querySelectorAll<HTMLInputElement>('input')]

  const step = (id: string, value: string, state: 'empty' | 'waiting' | 'saved') => {
    const el = byId(id)
    el.dataset.state = state
    el.querySelector('b')!.textContent = value
    el.querySelector('span')!.textContent = state === 'saved' ? 'Saved' : state === 'waiting' ? 'Waiting for a connection' : 'Not yet'
  }

  function draw() {
    const waiting = (k: string) => b.queue.some(q => q.kind === k)
    const done = paid(b)
    cabin.closest('.plane')!.classList.toggle('cut', !b.online)
    step('step-seat', b.seat ?? 'Pick one', waiting('seat') ? 'waiting' : b.seat ? 'saved' : 'empty')
    step('step-extras', b.extras.length ? `${b.extras.length} added` : 'None', waiting('extras') ? 'waiting' : b.extras.length ? 'saved' : 'empty')
    step('step-pay', done ? `AED ${charged(b)[0]}` : `AED ${total(b.extras)}`, waiting('pay') ? 'waiting' : done ? 'saved' : 'empty')
    const locked = done || waiting('pay')
    seats.forEach(s => { s.disabled = TAKEN.has(s.value) || locked; s.checked = s.value === b.seat })
    extras.forEach(x => { x.disabled = locked; x.checked = b.extras.includes(x.value) })
    payBtn.disabled = !b.seat || done
    payBtn.textContent = done ? 'Paid' : `Pay AED ${total(b.extras)}`
    again.hidden = !done
    cable.checked = b.online

    if (done && b.presses > 1) live.textContent = `You pressed pay ${b.presses} times. You were charged once, AED ${charged(b)[0]}, and seat ${b.server.seat} is yours.`
    else if (done) live.textContent = `Booked. Seat ${b.server.seat} is yours. Next time, cut the connection before you pay.`
    else if (!b.online && waiting('pay')) live.textContent = 'Your payment is waiting. Press pay again if you like, then reconnect.'
    else if (!b.online && b.queue.length) live.textContent = 'You are offline, but your choices are kept. Keep going.'
    else if (!b.online) live.textContent = 'The connection is gone. Carry on booking anyway.'
    else if (b.seat) live.textContent = `Seat ${b.seat} is held for you. Now try cutting the connection, and then pay.`
    else live.textContent = 'Pick a seat to start.'
  }

  seats.forEach(s => s.addEventListener('change', () => { b = pickSeat(b, s.value); draw() }))
  extras.forEach(x => x.addEventListener('change', () => { b = setExtras(b, extras.filter(e => e.checked).map(e => e.value)); draw() }))
  payBtn.addEventListener('click', () => { b = pay(b); draw() })
  cable.addEventListener('change', () => { b = setOnline(b, cable.checked); draw() })
  again.addEventListener('click', () => { b = newBooking(); draw(); seats.find(s => !s.disabled)?.focus({ preventScroll: true }) })
  draw()
}
