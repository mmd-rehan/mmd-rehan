export const MACHINES = 300_000

export interface FleetLayout {
  cell: number      // device px per machine
  gap: number       // device px between halls
  hallCols: number
  hallRows: number
  hallsX: number
  hallsY: number
  cols: number
  rows: number
  offsetX: number   // device px, centres the grid
  width: number     // device px
  height: number
}

/**
 * Fits exactly 300,000 machines into a full-width canvas. The cell is a whole number of device
 * pixels, so every machine stays a crisp square and none of them is there for show. Picks the
 * biggest cell whose wall still fits the height it is given.
 */
export function layoutFleet(width: number, maxHeight: number, dpr: number): FleetLayout {
  const gap = Math.round(5 * dpr)
  const fit = (cell: number): FleetLayout => {
    const hallsX = Math.max(3, Math.round(width / (112 * dpr)))
    const hallCols = Math.max(1, Math.floor((width - (hallsX - 1) * gap) / (hallsX * cell)))
    const cols = hallCols * hallsX
    const rows = Math.ceil(MACHINES / cols)
    const hallsY = Math.max(1, Math.round((rows * cell) / (112 * dpr)))
    const hallRows = Math.ceil(rows / hallsY)
    const used = cols * cell + (hallsX - 1) * gap
    return {
      cell, gap, hallCols, hallRows, hallsX, hallsY, cols, rows,
      offsetX: Math.floor((width - used) / 2),
      width,
      height: rows * cell + (hallsY - 1) * gap,
    }
  }
  let best = fit(1)
  for (let cell = 2; cell <= 12; cell++) {
    const l = fit(cell)
    if (l.height > maxHeight) break
    best = l
  }
  return best
}

/** Device pixel to grid position. Points in the aisles snap to the nearest machine. */
export function cellAt(l: FleetLayout, x: number, y: number): [number, number] {
  const axis = (p: number, per: number, halls: number, total: number) => {
    const pitch = per * l.cell + l.gap
    const hall = Math.min(halls - 1, Math.max(0, Math.floor(p / pitch)))
    const inside = Math.min(per - 1, Math.max(0, Math.floor((p - hall * pitch) / l.cell)))
    return Math.min(total - 1, hall * per + inside)
  }
  return [axis(x - l.offsetX, l.hallCols, l.hallsX, l.cols), axis(y, l.hallRows, l.hallsY, l.rows)]
}

export const hallOf = (l: FleetLayout, col: number, row: number) =>
  Math.floor(row / l.hallRows) * l.hallsX + Math.floor(col / l.hallCols) + 1
