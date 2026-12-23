import { byId } from './dom'
import { pictureUrl } from '../hero/portraitEngine'

export const MAIL = 'hi@mmd-rehan.com'

export interface Brief { what: string; who: string; state: string }

export function writeEmail({ what, who, state }: Brief) {
  const forWho = who.trim() ? ` for ${who.trim()}` : ''
  return { subject: `I need ${what}${forWho}`, body: `Hi Rehan,\n\nI need ${what}${forWho}. ${state}\n\n` }
}

export const mailto = (b: Brief) => {
  const { subject, body } = writeEmail(b)
  return `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

/** The face at the end answers what you pick, with the same pictures as the hero. */
export function startContact() {
  const form = byId<HTMLFormElement>('brief'), face = byId<HTMLImageElement>('brief-face'), link = byId<HTMLAnchorElement>('brief-send')
  const show = (name: string) => { const u = pictureUrl(name, 640); if (!face.src.endsWith(u)) face.src = u }
  const mood = () => (form.elements.namedItem('state') as HTMLSelectElement).selectedOptions[0].dataset.face ?? 'rest'
  const draw = () => {
    const f = new FormData(form)
    link.href = mailto({ what: String(f.get('what')), who: String(f.get('who')), state: String(f.get('state')) })
  }
  form.addEventListener('input', () => { draw(); show(mood()) })
  form.addEventListener('submit', e => { e.preventDefault(); link.click() })
  for (const ev of ['pointerenter', 'focus']) link.addEventListener(ev, () => show('hearts'))
  for (const ev of ['pointerleave', 'blur']) link.addEventListener(ev, () => show(mood()))
  draw()

  const copy = byId<HTMLButtonElement>('copy')
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(MAIL)
      copy.textContent = 'Copied'
    } catch {
      getSelection()?.selectAllChildren(byId('addr'))
      copy.textContent = 'Selected, press copy'
    }
    setTimeout(() => { copy.textContent = 'Copy address' }, 1800)
  })
}
