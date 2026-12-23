import { byId } from './dom'
import { clock, planCall, moved, sails } from './portPlan'

const HOURS = 42

export function startPort() {
  const range = byId<HTMLInputElement>('ship'), chart = byId('port-chart'), status = byId('port-status'), out = byId('ship-delay')
  const original = planCall(0)
  const pct = (h: number) => `${(h / HOURS) * 100}%`

  chart.innerHTML =
    `<div class="port-days" aria-hidden="true">${['Day one', 'Day two'].map((d, i) => `<span style="left:${pct(i * 24)}">${d}</span>`).join('')}</div>` +
    original.map(j => `<div class="job" id="job-${j.id}"><b>${j.name}</b><time></time><div class="lane"><i class="was" style="left:${pct(j.start)};width:${pct(j.hours)}"></i><i class="now" style="width:${pct(j.hours)}"></i></div></div>`).join('')

  function draw() {
    const late = Number(range.value), jobs = planCall(late), n = moved(jobs, original)
    out.textContent = late ? `${late} ${late === 1 ? 'hour' : 'hours'} late` : 'On time'
    range.setAttribute('aria-valuetext', out.textContent)
    range.style.setProperty('--at', String(late / Number(range.max)))
    jobs.forEach((j, i) => {
      const row = byId(`job-${j.id}`)
      row.classList.toggle('moved', j.start !== original[i].start)
      row.querySelector<HTMLElement>('.now')!.style.left = pct(j.start)
      row.querySelector('time')!.textContent = clock(j.start)
    })
    const why = jobs.filter(j => j.reason).map(j => (j.reason === 'berth' ? 'another ship has the berth until 02:00' : 'customs opens at 08:00'))
    status.textContent = !late
      ? `She sails at ${clock(sails(jobs))}. Now make her late.`
      : `${n} teams have a new time. She sails at ${clock(sails(jobs))}${why.length ? `, because ${why.join(' and ')}` : ''}.`
  }
  range.addEventListener('input', draw)
  draw()
}
