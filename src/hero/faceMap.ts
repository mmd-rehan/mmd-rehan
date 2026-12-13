/* Where things are on Rehan's face, in 0..1 picture space (u right, v down), measured on
   public/portrait/1024/rest.webp. Every one of the 59 pictures is pixel-aligned to it,
   so one map serves them all. */

export type Zone = 'hair' | 'brow' | 'eyeL' | 'eyeR' | 'nose' | 'mouth' | 'cheek' | 'chin'

/** Midpoint between the pupils, (.395, .505) and (.625, .505): gaze is measured from here. */
export const GAZE_CENTRE: readonly [number, number] = [0.51, 0.505]

/** The point the head leans around: the middle of the opaque area (alpha bbox .18–.82 by .01–.93). */
export const HEAD_CENTRE: readonly [number, number] = [0.5, 0.47]

/** Points the idle acts aim at: the fly lands on the nose, the ghost hand tugs a cheek. */
export const SPOT = {
  nose: [0.5, 0.62],
  brow: [0.51, 0.32],
  cheekR: [0.68, 0.6],
  cheekL: [0.33, 0.6],
  mouth: [0.5, 0.72],
} as const satisfies Record<string, readonly [number, number]>

/** The hairline dips at the centre (.215) and rises toward the temples (about .30 at u .3 and .7). */
const hairline = (u: number) => 0.215 + 2 * (u - 0.5) * (u - 0.5)

/**
 * Which part of the face a point on the opaque picture is. Callers only ask for points that
 * are solid in the alpha map, so anything left over after the features is skin.
 * The beard counts as cheek on the sides and chin below the mouth, never as hair.
 */
export function zoneAt(u: number, v: number): Zone {
  if (v < hairline(u)) return 'hair'
  // the hair comes down the sides to the tops of the ears
  if ((u < 0.255 || u > 0.75) && v < 0.46) return 'hair'
  // forehead and eyebrows
  if (v < 0.45) return 'brow'
  if (Math.abs(v - 0.5) < 0.045 && u > 0.31 && u < 0.465) return 'eyeL'
  if (Math.abs(v - 0.5) < 0.045 && u > 0.55 && u < 0.71) return 'eyeR'
  // a narrow bridge between the eyes that widens to the nostrils at the tip
  if (v < 0.665 && Math.abs(u - 0.5) < (v < 0.56 ? 0.045 : 0.075)) return 'nose'
  // moustache and lips
  if (v >= 0.665 && v < 0.765 && Math.abs(u - 0.5) < 0.13) return 'mouth'
  return v >= 0.765 ? 'chin' : 'cheek'
}
