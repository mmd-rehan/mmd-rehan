import { byId, reducedMotion, whenSeen } from './dom'
import { CHANNELS, costLine, MENU, split, STATIONS, type Station } from './kitchenLogic'

export function startKitchen() {
  const menu = byId('menu'), rails = byId('rails'), pass = byId('pass'), status = byId('kitchen-status'), cost = byId('kitchen-cost')
  let next = 101
  const left = new Map<number, number>()

  rails.innerHTML = (Object.keys(STATIONS) as Station[])
    .map(s => `<section class="rail" aria-label="${STATIONS[s]}"><h3>${STATIONS[s]}</h3><ol id="rail-${s}"></ol></section>`).join('')

  function finish(order: number, from: string) {
    const n = left.get(order)! - 1
    left.set(order, n)
    if (n) return
    left.delete(order)
    const li = document.createElement('li')
    li.innerHTML = `<b>${order}</b> ${from}`
    pass.prepend(li)
    while (pass.children.length > 5) pass.lastElementChild!.remove()
    status.textContent = `Order ${order} is complete. Every section finished its part, so it goes to ${from.startsWith('Table') ? from.toLowerCase() : from === 'Own rider' ? 'your own rider' : from}.`
  }

  MENU.forEach(dish => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'dish'
    b.innerHTML = `<b>${dish.name}</b><span>AED ${dish.price}</span>`
    b.addEventListener('click', () => {
      const order = next++, from = CHANNELS[order % CHANNELS.length], parts = split(order, dish)
      left.set(order, parts.length)
      status.textContent = parts.length > 1 ? `Order ${order} split into ${parts.length} parts.` : `Order ${order} went straight to ${STATIONS[parts[0].station].toLowerCase()}.`
      cost.textContent = costLine(dish)
      parts.forEach(p => {
        const li = document.createElement('li')
        li.className = 'ticket'
        li.style.setProperty('--cook', `${p.seconds}s`)
        li.innerHTML = `<b>${order}</b><span>${p.item}</span><small>${from}</small><i></i>`
        byId(`rail-${p.station}`).append(li)
        setTimeout(() => { li.remove(); finish(order, from) }, (reducedMotion() ? 0.5 : 1) * p.seconds * 1000)
      })
    })
    menu.append(b)
  })

  // open with a few orders on the rails, so it is clear what the buttons do
  whenSeen(rails, () => [0, 2, 3].forEach((i, n) => setTimeout(() => (menu.children[i] as HTMLElement).click(), n * 700)), 0.6)
}
