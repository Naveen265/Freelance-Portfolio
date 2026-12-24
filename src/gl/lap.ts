/**
 * The circuit: one closed line down the middle of every stroke of the NK logo,
 * in the logo's own coordinates (x 0 to 146, y 0 to 100, y down).
 * Kept free of three.js so the nav can draw its map before the 3D arrives.
 */
type P = { x: number; y: number }
const corners: (P & { r: number })[] = [
  { x: 9.5, y: 122, r: 13 },
  { x: 9.5, y: -7.1, r: 4.4 },
  { x: 72.5, y: 107.2, r: 4.4 },
  { x: 72.5, y: -17, r: 11 },
  { x: 147.2, y: -17, r: 6 },
  { x: 103, y: 50, r: 8 },
  { x: 150.5, y: 122, r: 7 },
]

function trace() {
  const dense: P[] = []
  const n = corners.length
  corners.forEach((c, i) => {
    const before = corners[(i + n - 1) % n]
    const after = corners[(i + 1) % n]
    const unit = (a: P, b: P) => { const l = Math.hypot(b.x - a.x, b.y - a.y); return { x: (b.x - a.x) / l, y: (b.y - a.y) / l } }
    const a = unit(before, c)
    const b = unit(c, after)
    const cross = a.x * b.y - a.y * b.x
    const turn = Math.atan2(cross, a.x * b.x + a.y * b.y)
    const tangent = c.r * Math.tan(Math.abs(turn) / 2)
    const start = { x: c.x - a.x * tangent, y: c.y - a.y * tangent }
    const side = Math.sign(turn)
    const centre = { x: start.x - a.y * side * c.r, y: start.y + a.x * side * c.r }
    const from = Math.atan2(start.y - centre.y, start.x - centre.x)
    for (let k = 0; k <= 24; k++) {
      const angle = from + (turn * k) / 24
      dense.push({ x: centre.x + Math.cos(angle) * c.r, y: centre.y + Math.sin(angle) * c.r })
    }
  })
  return dense
}

const SAMPLES = 900
/** Evenly spaced points, starting on the grid: the long straight under the letters. */
export const line: P[] = (() => {
  const loop = trace()
  loop.push(loop[0])
  const at = [0]
  for (let i = 1; i < loop.length; i++) at.push(at[i - 1] + Math.hypot(loop[i].x - loop[i - 1].x, loop[i].y - loop[i - 1].y))
  const total = at[at.length - 1]
  const point = (d: number) => {
    const want = ((d % total) + total) % total
    let i = 1
    while (at[i] < want) i++
    const k = (want - at[i - 1]) / (at[i] - at[i - 1] || 1)
    return { x: loop[i - 1].x + (loop[i].x - loop[i - 1].x) * k, y: loop[i - 1].y + (loop[i].y - loop[i - 1].y) * k }
  }
  let grid = 0
  let best = 1e9
  for (let d = 0; d < total; d += total / 2000) {
    const p = point(d)
    const miss = Math.hypot(p.x - 84, p.y - 122)
    if (miss < best) { best = miss; grid = d }
  }
  return Array.from({ length: SAMPLES }, (_, i) => point(grid + (i / SAMPLES) * total))
})()

export const lapPath = `M${line.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}Z`

/** Fraction of the lap closest to a spot in logo coordinates. */
export const lapAt = (x: number, y: number) => {
  let best = 0
  line.forEach((p, i) => {
    if (Math.hypot(p.x - x, p.y - y) < Math.hypot(line[best].x - x, line[best].y - y)) best = i
  })
  return best / SAMPLES
}

/** Where the car slows for each project: halfway up each stroke of the N. */
export const stops = [lapAt(9.5, 62), lapAt(38, 45), lapAt(72.5, 52)]
