// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { charged, newBooking, paid, pay, pickSeat, setExtras, setOnline, total } from './bookingState'
import { writeEmail } from './contact'
import { cellAt, layoutFleet, MACHINES } from './fleetLayout'
import { buildOrder, escapeHl7, toText, type Prescription } from './hl7'
import { dishCost, MENU, split } from './kitchenLogic'
import { BERTH_BUSY, CUSTOMS, planCall } from './portPlan'

describe('fleet wall', () => {
  it.each([[390, 844, 3], [768, 1024, 2], [1440, 900, 1], [1440, 900, 2], [1920, 1080, 1], [3440, 1440, 1]])(
    'has room for all 300,000 machines at %ix%i @%i', (w, h, dpr) => {
      const l = layoutFleet(w * dpr, h * 0.94 * dpr, dpr)
      expect(l.cols * l.rows).toBeGreaterThanOrEqual(MACHINES)
      expect(l.cols * (l.rows - 1)).toBeLessThan(MACHINES)
      expect(l.cols * l.cell + (l.hallsX - 1) * l.gap).toBeLessThanOrEqual(l.width)
      expect(l.hallRows * l.hallsY).toBeGreaterThanOrEqual(l.rows)
    })
  it('maps every corner of the canvas to a machine', () => {
    const l = layoutFleet(2880, 1692, 2)
    expect(cellAt(l, 0, 0)).toEqual([0, 0])
    expect(cellAt(l, 2880, l.height + 50)).toEqual([l.cols - 1, l.rows - 1])
  })
})

describe('booking', () => {
  it('charges once however many times pay is pressed offline', () => {
    let b = setOnline(pickSeat(newBooking(), '7C'), false)
    b = pay(pay(pay(setExtras(b, ['bag']))))
    expect(paid(b)).toBe(false)
    b = setOnline(b, true)
    expect(charged(b)).toEqual([total(['bag'])])
    expect(b.server.seat).toBe('7C')
    expect(b.server.extras).toEqual(['bag'])
    expect(b.queue).toEqual([])
  })
  it('will not pay without a seat, or change a seat after paying', () => {
    expect(paid(pay(newBooking()))).toBe(false)
    const b = pay(pickSeat(newBooking(), '7C'))
    expect(pickSeat(b, '8A').seat).toBe('7C')
    expect(charged(pay(b))).toHaveLength(1)
  })
})

describe('HL7 order', () => {
  const p: Prescription = { given: 'Sara', family: 'O|Neil^', drug: 'AMOX500', times: 'TID', days: 7 }
  const segs = toText(buildOrder(p, '202612231400')).split('\r')
  it('escapes the delimiters', () => {
    expect(escapeHl7('a|b^c&d~e\\')).toBe('a\\F\\b\\S\\c\\T\\d\\R\\e\\E\\')
    expect(segs[1].split('|')).toHaveLength(6)
    expect(segs[1].split('|')[5].split('^')).toHaveLength(2)
  })
  it('puts the values in the right RXE fields', () => {
    const rxe = segs[3].split('|')
    expect(rxe[1]).toBe('1^TID^D7')
    expect(rxe[2].split('^')[0]).toBe('AMOX500')
    expect(rxe[5].split('^')[0]).toBe('CAP')
    expect(rxe[10]).toBe('21')
  })
})

describe('kitchen', () => {
  it('sends every part of a dish to a station and costs less than it sells for', () => {
    for (const d of MENU) {
      expect(split(1, d)).toHaveLength(d.parts.length)
      expect(dishCost(d)).toBeLessThan(d.price)
    }
    expect(dishCost(MENU[0])).toBe(11.8)
  })
})

describe('port plan', () => {
  it('keeps a legal order for every delay', () => {
    for (let late = 0; late <= 16; late++) {
      const j = Object.fromEntries(planCall(late).map(x => [x.id, x]))
      const berth = j.pilot.start + 1, sail = j.sail.start + j.sail.hours
      expect(berth).toBeGreaterThanOrEqual(j.arrive.start + 2)
      expect(berth >= BERTH_BUSY[1] || sail <= BERTH_BUSY[0]).toBe(true)
      expect(j.customs.start % 24).toBeGreaterThanOrEqual(CUSTOMS[0])
      expect(j.customs.start % 24).toBeLessThan(CUSTOMS[1])
      expect(j.unload.start).toBe(j.customs.start + 1)
      expect(sail).toBeLessThanOrEqual(42)
    }
  })
  it('absorbs a small delay and loses the berth on a big one', () => {
    expect(planCall(2).some(j => j.reason)).toBe(false)
    expect(planCall(4).find(j => j.id === 'pilot')!.reason).toBe('berth')
  })
})

describe('contact email', () => {
  it('reads as a sentence with or without a company', () => {
    expect(writeEmail({ what: 'a website', who: ' my clinic ', state: 'It is a new idea.' }).body).toContain('I need a website for my clinic. It is a new idea.')
    expect(writeEmail({ what: 'a website', who: '', state: '' }).subject).toBe('I need a website')
  })
})
