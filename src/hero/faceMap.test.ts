import { describe, expect, it } from 'vitest'
import { SPOT, zoneAt } from './faceMap'

describe('zoneAt (measured on rest.webp)', () => {
  it.each([
    ['left pupil', 0.395, 0.505, 'eyeL'],
    ['right pupil', 0.625, 0.505, 'eyeR'],
    ['nose bridge', 0.5, 0.52, 'nose'],
    ['nose tip', 0.5, 0.62, 'nose'],
    ['left nostril', 0.44, 0.64, 'nose'],
    ['moustache', 0.5, 0.68, 'mouth'],
    ['lips', 0.5, 0.72, 'mouth'],
    ['lip corner', 0.39, 0.71, 'mouth'],
    ['forehead', 0.5, 0.3, 'brow'],
    ['left eyebrow', 0.38, 0.41, 'brow'],
    ['top of hair', 0.5, 0.1, 'hair'],
    ['fringe above hairline', 0.5, 0.19, 'hair'],
    ['left side hair', 0.22, 0.32, 'hair'],
    ['right side hair', 0.77, 0.36, 'hair'],
    ['left cheek', 0.32, 0.6, 'cheek'],
    ['right cheek', 0.69, 0.6, 'cheek'],
    ['left ear', 0.2, 0.55, 'cheek'],
    ['beard on the jaw', 0.29, 0.72, 'cheek'],
    ['beard on the chin', 0.5, 0.86, 'chin'],
    ['bottom of the beard', 0.5, 0.91, 'chin'],
  ])('%s', (_name, u, v, zone) => {
    expect(zoneAt(u, v)).toBe(zone)
  })

  it('puts each act target in the zone it is named after', () => {
    expect(zoneAt(...SPOT.nose)).toBe('nose')
    expect(zoneAt(...SPOT.brow)).toBe('brow')
    expect(zoneAt(...SPOT.mouth)).toBe('mouth')
    expect(zoneAt(...SPOT.cheekL)).toBe('cheek')
    expect(zoneAt(...SPOT.cheekR)).toBe('cheek')
  })
})
