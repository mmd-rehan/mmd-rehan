import { startContact } from '../home/contact'
import { byId } from '../home/dom'
import { clean, fix, SHEET, type Job } from './deliveries'

const PROBLEM = {
  duplicate: { text: 'Entered twice', action: 'Remove the copy' },
  date: { text: 'No date, so nobody is going', action: 'Set to 25 December' },
  driver: { text: 'No driver', action: 'Assign Bilal' },
}

function startSheet() {
  const box = byId('sheet'), toggle = byId<HTMLInputElement>('as-app'), status = byId('sheet-status')
  let jobs: Job[] = clean(SHEET)

  const asSheet = () => `<table><thead><tr><th></th>${['A', 'B', 'C', 'D', 'E'].map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${
    [['Customer', 'date', 'AREA', 'Driver', 'status'], ...SHEET.map(r => [r.customer, r.date, r.area, r.driver, r.status])]
      .map((r, i) => `<tr><th>${i + 1}</th>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`

  const asApp = () => `<ul>${[...jobs].sort((a, b) => Number(!!b.problem) - Number(!!a.problem) || a.day! - b.day!).map(j => `<li${j.problem ? ' class="problem"' : ''}>
      <b>${j.customer}</b><span>${j.area}</span><span>${j.day ? `${j.day} December` : 'No date'}</span><span>${j.driver ?? 'Nobody'}</span>
      ${j.problem ? `<em>${PROBLEM[j.problem].text}</em><button class="btn" type="button" data-fix="${j.id}">${PROBLEM[j.problem].action}</button>` : '<em>Ready</em>'}</li>`).join('')}</ul>`

  function draw() {
    const app = toggle.checked, left = jobs.filter(j => j.problem).length
    box.innerHTML = app ? asApp() : asSheet()
    box.classList.toggle('app', app)
    status.textContent = !app
      ? 'Six deliveries, typed by three people. Turn it into an app and see what it was hiding.'
      : left ? `Same data. It was hiding ${left} ${left === 1 ? 'problem' : 'problems'}, and now each one has a button.`
        : `${jobs.length} real deliveries, all ready. The spreadsheet said six.`
  }
  toggle.addEventListener('change', () => { if (!toggle.checked) jobs = clean(SHEET); draw() })
  box.addEventListener('click', e => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-fix]')
    if (!b) return
    jobs = fix(jobs, Number(b.dataset.fix))
    draw()
    // the button that was pressed is gone, so hand the keyboard to the next one
    ;(box.querySelector<HTMLElement>('[data-fix]') ?? toggle).focus({ preventScroll: true })
  })
  draw()
}

for (const start of [startSheet, startContact]) {
  try { start() } catch (err) { console.error(err) }
}
