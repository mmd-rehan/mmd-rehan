/** Builds an HL7 v2.5 pharmacy order (RDE^O11) from a prescription form. */
export interface Prescription {
  given: string
  family: string
  drug: keyof typeof DRUGS
  times: keyof typeof TIMES
  days: number
}

export const DRUGS = {
  AMOX500: { name: 'Amoxicillin 500 mg', form: 'CAP', formName: 'Capsule' },
  CETI10: { name: 'Cetirizine 10 mg', form: 'TAB', formName: 'Tablet' },
  METF500: { name: 'Metformin 500 mg', form: 'TAB', formName: 'Tablet' },
} as const

export const TIMES = {
  QD: { label: 'once a day', perDay: 1 },
  BID: { label: 'twice a day', perDay: 2 },
  TID: { label: 'three times a day', perDay: 3 },
} as const

const ESC: Record<string, string> = { '\\': '\\E\\', '|': '\\F\\', '^': '\\S\\', '&': '\\T\\', '~': '\\R\\' }
/** The five delimiter characters would break the message, so HL7 has an escape for each. */
export const escapeHl7 = (s: string) => s.replace(/[\\|^&~]/g, c => ESC[c])

export const quantity = (p: Prescription) => TIMES[p.times].perDay * p.days

/** A piece of a segment. `field` names the form input it came from. */
export interface Part { text: string; field?: keyof Prescription | 'quantity' }
export type Segment = Part[]

export function buildOrder(p: Prescription, stamp: string): Segment[] {
  const d = DRUGS[p.drug]
  return [
    [{ text: `MSH|^~\\&|UMF|CLINIC|AUTHORITY|DUBAI|${stamp}||RDE^O11^RDE_O11|MSG00417|P|2.5` }],
    [{ text: 'PID|1||204417^^^UMF^MR||' }, { text: escapeHl7(p.family), field: 'family' }, { text: '^' }, { text: escapeHl7(p.given), field: 'given' }],
    [{ text: 'ORC|NW|RX88120' }],
    [
      { text: 'RXE|1^' }, { text: p.times, field: 'times' }, { text: '^' }, { text: `D${p.days}`, field: 'days' },
      { text: '|' }, { text: `${p.drug}^${d.name}^L`, field: 'drug' }, { text: '|1||' }, { text: `${d.form}^${d.formName}`, field: 'drug' },
      { text: '|||||' }, { text: String(quantity(p)), field: 'quantity' }, { text: `|${d.form}` },
    ],
    [{ text: 'RXR|PO^Oral' }],
  ]
}

export const toText = (segments: Segment[]) => segments.map(s => s.map(p => p.text).join('')).join('\r')
