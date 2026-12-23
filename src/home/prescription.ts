import { byId, reducedMotion } from './dom'
import { buildOrder, quantity, type Prescription } from './hl7'

export function startPrescription() {
  const form = byId<HTMLFormElement>('rx-form'), out = byId('rx-message'), status = byId('rx-status')
  const route = [...byId('rx-route').children] as HTMLElement[]
  const d = new Date(), two = (n: number) => String(n).padStart(2, '0')
  const stamp = `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}${two(d.getHours())}${two(d.getMinutes())}`
  let run = 0

  const read = (): Prescription => {
    const f = new FormData(form)
    return {
      given: String(f.get('given')).trim(), family: String(f.get('family')).trim(),
      drug: f.get('drug') as Prescription['drug'], times: f.get('times') as Prescription['times'],
      days: Math.min(30, Math.max(1, Number(f.get('days')) || 1)),
    }
  }

  function draw(touched?: string) {
    const p = read()
    out.replaceChildren(...buildOrder(p, stamp).map(seg => {
      const line = document.createElement('div')
      seg.forEach(part => {
        if (!part.field) return line.append(part.text)
        const m = document.createElement('mark')
        m.textContent = part.text
        m.dataset.field = part.field
        // quantity is worked out from the times and the days, so it lights up with both
        if (part.field === touched || (part.field === 'quantity' && (touched === 'times' || touched === 'days'))) m.className = 'hit'
        line.append(m)
      })
      return line
    }))
    byId('rx-quantity').textContent = String(quantity(p))
  }

  const reset = () => { run++; route.forEach(r => delete r.dataset.state); status.textContent = 'Change anything on the form and watch the message.' }
  form.addEventListener('input', e => {
    const name = (e.target as HTMLInputElement).name
    draw(name)
    reset()
    if (/[|^&~\\]/.test((e.target as HTMLInputElement).value)) status.textContent = 'That character would normally break the message. It has been escaped, so this one still works.'
  })
  form.addEventListener('focusin', e => draw((e.target as HTMLInputElement).name))
  form.addEventListener('submit', e => {
    e.preventDefault()
    reset()
    const mine = run, wait = reducedMotion() ? 0 : 750
    const said = ['Sent from the clinic.', 'The health authority accepted it. Now it goes to the insurer.', 'The insurer has it for billing. Nobody typed it twice.']
    route.forEach((r, i) => setTimeout(() => {
      if (mine !== run) return
      r.dataset.state = 'done'
      status.textContent = said[i]
    }, i * wait))
  })
  draw()
}
