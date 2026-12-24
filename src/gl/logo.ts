import { Shape, Vector2 } from 'three'

const cache = new Map<string, Vector2[]>()

/** Traces one of the brand outlines into a shape. Logo units, y flipped to point up. */
export function logoShape(d: string) {
  let points = cache.get(d)
  if (!points) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', d)
    const length = path.getTotalLength()
    const steps = 260
    points = Array.from({ length: steps }, (_, i) => {
      const p = path.getPointAtLength((i / steps) * length)
      return new Vector2(p.x, -p.y)
    })
    cache.set(d, points)
  }
  return new Shape(points)
}
