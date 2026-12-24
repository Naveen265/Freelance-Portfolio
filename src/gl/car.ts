import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, DoubleSide,
  ExtrudeGeometry, Group, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace,
  TubeGeometry, Vector2, Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CHEVRON, N } from '../brand'
import { logoShape } from './logo'

/** Metres. +x is forward, +y up, wheels touch y = 0. An original single-seater, not any team's car. */
const FRONT = 1.72
const REAR = -1.62

const ORANGE = '#FF4D2E'
/** The brand orange a touch yellower, because shading pulls orange towards red. */
const GLOSS = '#FF5524'
const BLACK = '#0A0A0B'
const PAPER = '#F5F5F0'

type Section = { x: number; y: number; w: number; h: number; z?: number; n?: number; pinch?: number }

/** Skins a run of superellipse cross-sections. uv.x runs nose to tail, uv.y runs round from the belly. */
function loft(sections: Section[], around = 28, steps = 6) {
  const curve = (pick: (s: Section) => number) => (t: number) => {
    const f = t * (sections.length - 1)
    const i = Math.min(sections.length - 2, Math.floor(f))
    const k = f - i
    const at = (j: number) => pick(sections[Math.max(0, Math.min(sections.length - 1, j))])
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    return 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3)
  }
  const get = {
    x: curve(s => s.x), y: curve(s => s.y), z: curve(s => s.z ?? 0), w: curve(s => s.w), h: curve(s => s.h),
    n: curve(s => s.n ?? 2.6), pinch: curve(s => s.pinch ?? 0),
  }
  const rings = (sections.length - 1) * steps
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  const span = sections[0].x - sections[sections.length - 1].x
  for (let r = 0; r <= rings; r++) {
    const t = r / rings
    const x = get.x(t)
    const p = 2 / get.n(t)
    for (let a = 0; a <= around; a++) {
      const angle = -Math.PI / 2 + (a / around) * Math.PI * 2
      const c = Math.cos(angle)
      const s = Math.sin(angle)
      const sy = Math.sign(s) * Math.abs(s) ** p
      const sz = Math.sign(c) * Math.abs(c) ** p
      position.push(x, get.y(t) + sy * get.h(t), get.z(t) + sz * get.w(t) * (1 - get.pinch(t) * (sy * 0.5 + 0.5)))
      uv.push((sections[0].x - x) / span, a / around)
    }
  }
  const row = around + 1
  for (let r = 0; r < rings; r++) {
    for (let a = 0; a < around; a++) {
      const i = r * row + a
      index.push(i, i + 1, i + row, i + 1, i + row + 1, i + row)
    }
  }
  // Flat caps, so intakes and the tail are closed.
  for (const r of [0, rings]) {
    const c = position.length / 3
    const t = r / rings
    position.push(get.x(t), get.y(t), get.z(t))
    uv.push(t, 0.5)
    for (let a = 0; a < around; a++) {
      const i = r * row + a
      if (r) index.push(c, i, i + 1)
      else index.push(c, i + 1, i)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** One wing element: an aerofoil swept from tip to tip. */
function blade(o: { x: number; y: number; half: number; chord: number; angle: number; sweep?: number; rise?: number; droop?: number; thick?: number }) {
  const foil = [[0, 0], [0.12, 0.5], [0.4, 0.62], [0.75, 0.34], [1, 0], [0.7, -0.12], [0.35, -0.36], [0.1, -0.34]]
  const span = 20
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  for (let s = 0; s <= span; s++) {
    const k = (s / span) * 2 - 1
    const e = Math.abs(k)
    const chord = o.chord * (1 - e * 0.18)
    const x0 = o.x - (o.sweep ?? 0) * e
    const y0 = o.y + (o.rise ?? 0) * e ** 2 - (o.droop ?? 0) * Math.max(0, 1 - e * 3.2) ** 2
    for (const [fx, fy] of foil) {
      const dx = fx * chord
      const dy = fy * (o.thick ?? 0.024) * 1.4
      position.push(x0 - dx * Math.cos(o.angle) - dy * Math.sin(o.angle), y0 + dx * Math.sin(o.angle) + dy * Math.cos(o.angle), k * o.half)
      uv.push(s / span, fx)
    }
  }
  const m = foil.length
  for (let s = 0; s < span; s++) {
    for (let j = 0; j < m; j++) {
      const a = s * m + j
      const b = s * m + ((j + 1) % m)
      index.push(a, b, a + m, b, b + m, a + m)
    }
  }
  for (const s of [0, span]) for (let j = 1; j < m - 1; j++) index.push(s * m, s * m + j + (s ? 0 : 1), s * m + j + (s ? 1 : 0))
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** A thin upright plate drawn in side view (x, y) and placed at z. */
function plate(points: [number, number][], z: number, depth = 0.018) {
  const g = new ExtrudeGeometry(new Shape(points.map(([x, y]) => new Vector2(x, y))), { depth, bevelEnabled: false })
  return g.translate(0, 0, z - depth / 2)
}

/** A flat panel drawn from above as (x, z). */
function panel(points: [number, number][], y: number, depth: number) {
  const g = new ExtrudeGeometry(new Shape(points.map(([x, z]) => new Vector2(x, z))), { depth, bevelEnabled: false })
  return g.rotateX(Math.PI / 2).translate(0, y, 0)
}

const tube = (points: [number, number, number][], radius: number, segments = 24) =>
  new TubeGeometry(new CatmullRomCurve3(points.map(p => new Vector3(...p))), segments, radius, 8)

function rod(a: [number, number, number], b: [number, number, number], radius: number, flat = 1) {
  const from = new Vector3(...a)
  const to = new Vector3(...b)
  const length = from.distanceTo(to)
  const g = new CylinderGeometry(radius, radius, length, 8).scale(1, 1, flat)
  const m = new Matrix4().lookAt(from, to, new Vector3(0, 1, 0))
  return g.rotateX(Math.PI / 2).applyMatrix4(m).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
}

/** The logo cut as flat shapes, for the wing endplates. `side` decides which way it reads. */
function decal(path: string, x: number, y: number, z: number, height: number, side: 1 | -1) {
  const g = new ShapeGeometry(logoShape(path)).translate(-73, 50, 0).scale(height / 100, height / 100, 1)
  if (side < 0) g.rotateY(Math.PI)
  return g.translate(x, y, z)
}

function paint(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** Draws the logo centred at (x, y), `w` wide. `flip` is for the side of the car where forward runs left. */
function stamp(c: CanvasRenderingContext2D, x: number, y: number, w: number, tall: number, flip: [number, number], n: string, k: string) {
  c.save()
  c.translate(x, y)
  c.scale((w / 146) * flip[0], (tall / 100) * flip[1])
  c.translate(-73, -50)
  c.fillStyle = n
  c.fill(new Path2D(N))
  c.fillStyle = k
  c.fill(new Path2D(CHEVRON))
  c.restore()
}

/** The logo's chevron as a band across a panel: point towards the nose. */
function band(c: CanvasRenderingContext2D, x: number, width: number, reach: number, h: number, fill: string) {
  c.fillStyle = fill
  for (const [top, bottom] of [[0, h / 2], [h / 2, h]]) {
    const mid = (top + bottom) / 2
    c.beginPath()
    c.moveTo(x, mid)
    c.lineTo(x + reach, top)
    c.lineTo(x + reach + width, top)
    c.lineTo(x + width, mid)
    c.lineTo(x + reach + width, bottom)
    c.lineTo(x + reach, bottom)
    c.fill()
  }
}

export type PartName =
  | 'frontWing' | 'tub' | 'halo' | 'cover' | 'podLeft' | 'podRight' | 'floor' | 'rearWing' | 'engine'
  | 'wheelFL' | 'wheelFR' | 'wheelRL' | 'wheelRR'

export type Car = {
  root: Group
  parts: Record<PartName, Group>
  spinners: Group[]
  steerers: Group[]
  /** Nioh is driving. The ears stream back with speed: `wind` is 0 at rest, 1 flat out. */
  flap: (wind: number, seconds: number) => void
}

export function buildCar(): Car {
  const std = (color: string, roughness: number, metalness: number, extra = {}) =>
    new MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.5, ...extra })

  const podPaint = (flip: [number, number], side: number) => paint(1024, 512, c => {
    c.fillStyle = GLOSS
    c.fillRect(0, 0, 1024, 512)
    band(c, 640, 70, 120, 512, BLACK)
    c.fillStyle = BLACK
    c.fillRect(850, 0, 174, 512)
    c.fillStyle = BLACK
    c.fillRect(0, 0, 1024, 60)
    c.fillRect(0, 452, 1024, 60)
    stamp(c, 330, side, 270, 100, flip, PAPER, BLACK)
  })
  const mats = {
    orange: std(GLOSS, 0.34, 0.05),
    paper: std(PAPER, 0.42, 0.05),
    carbon: std('#1B1B1E', 0.46, 0.35),
    dark: std('#060607', 0.8, 0.1),
    metal: std('#8D8D92', 0.3, 0.9),
    rubber: std('#161618', 0.86, 0),
    glass: std('#0A0A0B', 0.08, 0.7),
    tub: std('#ffffff', 0.34, 0.05, {
      map: paint(1024, 512, c => {
        c.fillStyle = GLOSS
        c.fillRect(0, 0, 1024, 512)
        c.fillStyle = BLACK
        c.fillRect(0, 0, 90, 512)
        for (const [x, w, fill] of [[110, 26, PAPER], [180, 26, BLACK]] as const) {
          c.fillStyle = fill
          c.fillRect(x, 0, w, 512)
        }
        // Black underside either side of the seam at the belly.
        c.fillStyle = BLACK
        c.fillRect(0, 0, 1024, 74)
        c.fillRect(0, 438, 1024, 74)
      }),
    }),
    cover: std('#ffffff', 0.34, 0.05, {
      map: paint(1024, 1024, c => {
        c.fillStyle = BLACK
        c.fillRect(0, 0, 1024, 1024)
        c.fillStyle = GLOSS
        c.beginPath()
        c.moveTo(0, 300); c.lineTo(620, 400); c.lineTo(1024, 470); c.lineTo(1024, 554); c.lineTo(620, 624); c.lineTo(0, 724)
        c.fill()
      }),
    }),
    podLeft: std('#ffffff', 0.34, 0.05, { map: podPaint([1, -1], 118) }),
    podRight: std('#ffffff', 0.34, 0.05, { map: podPaint([-1, 1], 394) }),
    fur: std('#C4823F', 0.95, 0),
    cream: std('#F1E6D3', 0.95, 0),
    soot: std('#2B211C', 0.95, 0),
    fin: std('#ffffff', 0.4, 0.05, { side: DoubleSide }),
  }
  // A little of the paint's own colour glows through, so the shaded side stays orange.
  for (const m of [mats.orange, mats.paper, mats.tub, mats.cover, mats.podLeft, mats.podRight, mats.fin, mats.fur, mats.cream]) {
    m.emissive.set(m.map ? '#ffffff' : m === mats.fin || m === mats.orange ? GLOSS : m.color)
    m.emissiveMap = m.map
    m.emissiveIntensity = 0.36
  }
  type MatName = keyof typeof mats

  const root = new Group()
  const parts = {} as Record<PartName, Group>
  const spinners: Group[] = []
  const steerers: Group[] = []

  const build = (group: Group, pieces: [MatName, BufferGeometry][]) => {
    const by = new Map<MatName, BufferGeometry[]>()
    for (const [m, g] of pieces) {
      const flat = g.index ? g.toNonIndexed() : g
      by.set(m, [...(by.get(m) ?? []), flat])
    }
    for (const [m, list] of by) group.add(new Mesh(mergeGeometries(list)!, mats[m]))
  }
  const part = (name: PartName, pieces: [MatName, BufferGeometry][]) => {
    const group = new Group()
    parts[name] = group
    root.add(group)
    build(group, pieces)
    return group
  }
  const both = (make: (side: 1 | -1) => [MatName, BufferGeometry][]) => [...make(1), ...make(-1)]

  part('frontWing', [
    ['carbon', blade({ x: 2.98, y: 0.1, half: 0.96, chord: 0.3, angle: 0.07, sweep: 0.2, rise: 0.02, thick: 0.03 })],
    ['orange', blade({ x: 2.76, y: 0.135, half: 0.95, chord: 0.2, angle: 0.24, sweep: 0.2, rise: 0.035 })],
    ['carbon', blade({ x: 2.63, y: 0.19, half: 0.94, chord: 0.17, angle: 0.4, sweep: 0.19, rise: 0.045 })],
    ['paper', blade({ x: 2.53, y: 0.255, half: 0.93, chord: 0.13, angle: 0.56, sweep: 0.18, rise: 0.05 })],
    ...both(s => [
      ['orange', plate([[2.86, 0.05], [2.9, 0.15], [2.6, 0.33], [2.2, 0.35], [2.22, 0.05]], s * 0.965, 0.022)],
      ['carbon', plate([[2.95, 0.1], [2.78, 0.3], [2.6, 0.32], [2.68, 0.12]], s * 0.09, 0.02)],
      ['carbon', panel([[2.8, s * 0.97], [2.22, s * 0.97], [2.22, s * 1.02], [2.7, s * 1.02]], 0.07, 0.016)],
    ]),
  ])

  part('tub', [
    ['tub', loft([
      { x: 2.93, y: 0.285, w: 0.05, h: 0.026, n: 2.2 }, { x: 2.82, y: 0.3, w: 0.095, h: 0.052 }, { x: 2.45, y: 0.345, w: 0.125, h: 0.08 },
      { x: 1.95, y: 0.42, w: 0.165, h: 0.12, n: 3 }, { x: 1.4, y: 0.485, w: 0.205, h: 0.155, n: 3.2 }, { x: 0.85, y: 0.5, w: 0.27, h: 0.19, n: 3.4 },
      { x: 0.4, y: 0.485, w: 0.335, h: 0.21, n: 3.6 }, { x: -0.1, y: 0.47, w: 0.36, h: 0.22, n: 3.6 }, { x: -0.42, y: 0.47, w: 0.34, h: 0.22, n: 3.6 },
    ])],
    // Cockpit opening, headrest and driver.
    ['dark', new SphereGeometry(1, 24, 12).scale(0.44, 0.045, 0.235).translate(0.16, 0.69, 0)],
    ['carbon', new BoxGeometry(0.26, 0.15, 0.4).translate(-0.27, 0.72, 0)],
    ['carbon', new BoxGeometry(0.05, 0.13, 0.27).rotateZ(0.35).translate(0.42, 0.7, 0)],
    ['orange', new SphereGeometry(0.135, 28, 20).scale(1.12, 1.02, 0.94).translate(0.03, 0.795, 0)],
    ['glass', new SphereGeometry(0.139, 24, 10, 0, Math.PI * 2, 1.18, 0.5).scale(1.12, 1.02, 0.95).translate(0.036, 0.795, 0)],
    ['paper', new SphereGeometry(0.1375, 24, 6, 0, Math.PI * 2, 0.62, 0.14).scale(1.12, 1.02, 0.94).translate(0.03, 0.795, 0)],
    // A tuft that won't stay under the helmet.
    ...([[0.09, 0.93, 0, 0.05], [0.02, 0.955, 0.045, 0.055], [0.01, 0.96, -0.04, 0.058], [-0.06, 0.945, 0.01, 0.052], [-0.02, 0.985, 0, 0.04]] as const).map(([x, y, z, r], i): [MatName, BufferGeometry] =>
      [i % 3 ? 'fur' : 'cream', new SphereGeometry(r, 12, 10).scale(1.25, 0.85, 0.9).rotateZ(0.4).translate(x, y, z)]),
    ...both(s => [
      ['carbon', rod([0.62, 0.62, s * 0.24], [0.56, 0.69, s * 0.5], 0.011)],
      ['orange', new BoxGeometry(0.05, 0.075, 0.17).translate(0.55, 0.71, s * 0.54)],
      // Front suspension: two wishbones and a pushrod a side.
      ['carbon', rod([1.98, 0.5, s * 0.14], [FRONT + 0.02, 0.5, s * 0.72], 0.014, 2)],
      ['carbon', rod([1.44, 0.55, s * 0.17], [FRONT - 0.02, 0.5, s * 0.72], 0.014, 2)],
      ['carbon', rod([1.95, 0.34, s * 0.13], [FRONT + 0.02, 0.22, s * 0.72], 0.014, 2)],
      ['carbon', rod([1.4, 0.37, s * 0.17], [FRONT - 0.02, 0.22, s * 0.72], 0.014, 2)],
      ['metal', rod([1.62, 0.56, s * 0.15], [FRONT, 0.24, s * 0.7], 0.012)],
    ]),
  ])

  const ears = ([1, -1] as const).map(s => {
    const ear = new Group()
    build(ear, [
      ['fur', new SphereGeometry(1, 16, 14).scale(0.105, 0.12, 0.06).translate(0, -0.075, 0)],
      ['fur', new SphereGeometry(1, 14, 12).scale(0.1, 0.11, 0.058).translate(-0.015, -0.15, s * 0.014)],
      ['soot', new SphereGeometry(1, 14, 12).scale(0.088, 0.1, 0.052).translate(-0.025, -0.225, s * 0.02)],
      ['soot', new ConeGeometry(0.055, 0.12, 10).rotateX(Math.PI).translate(-0.035, -0.32, s * 0.026)],
    ])
    ear.position.set(-0.005, 0.93, s * 0.115)
    parts.tub.add(ear)
    return { ear, s }
  })
  const flap = (wind: number, seconds: number) => ears.forEach(({ ear, s }) => {
    const beat = Math.sin(seconds * (9 + wind * 16) + s) * (0.03 + wind * 0.13)
    ear.rotation.set(s * (-0.85 - wind * 0.4 + beat * 0.6), 0, -wind * 1.05 + beat)
  })
  flap(0, 0)

  part('halo', [
    ['carbon', tube([[-0.3, 0.72, -0.27], [-0.08, 0.85, -0.275], [0.3, 0.915, -0.2], [0.52, 0.915, 0], [0.3, 0.915, 0.2], [-0.08, 0.85, 0.275], [-0.3, 0.72, 0.27]], 0.032, 60)],
    ['carbon', tube([[0.53, 0.91, 0], [0.63, 0.82, 0], [0.74, 0.66, 0]], 0.026, 16)],
    ['orange', tube([[-0.06, 0.888, -0.27], [0.3, 0.95, -0.198], [0.52, 0.95, 0], [0.3, 0.95, 0.198], [-0.06, 0.888, 0.27]], 0.011, 50)],
  ])

  part('cover', [
    ['cover', loft([
      { x: -0.36, y: 0.87, w: 0.125, h: 0.125, n: 2.4 }, { x: -0.52, y: 0.82, w: 0.165, h: 0.18, n: 2.5, pinch: 0.1 },
      { x: -0.8, y: 0.71, w: 0.235, h: 0.27, n: 2.4, pinch: 0.45 }, { x: -1.15, y: 0.61, w: 0.235, h: 0.29, n: 2.3, pinch: 0.6 },
      { x: -1.55, y: 0.52, w: 0.165, h: 0.24, n: 2.2, pinch: 0.6 }, { x: -1.95, y: 0.45, w: 0.1, h: 0.15, n: 2.2, pinch: 0.5 }, { x: -2.2, y: 0.42, w: 0.06, h: 0.07, n: 2 },
    ], 36)],
    ['dark', new SphereGeometry(1, 20, 12).scale(0.03, 0.1, 0.098).translate(-0.352, 0.87, 0)],
    ['orange', plate([[-0.95, 0.84], [-1.35, 0.915], [-1.98, 0.86], [-2.02, 0.56], [-1.6, 0.7]], 0, 0.014)],
    ['orange', new BoxGeometry(0.1, 0.045, 0.2).translate(-0.44, 1.03, 0)],
    ['carbon', new BoxGeometry(0.05, 0.05, 0.05).translate(-0.44, 1.0, 0)],
  ])

  const pod = (s: 1 | -1): [MatName, BufferGeometry][] => [
    [s > 0 ? 'podRight' : 'podLeft', loft([
      { x: 0.46, y: 0.47, w: 0.2, h: 0.12, z: s * 0.56, n: 4 }, { x: 0.36, y: 0.45, w: 0.235, h: 0.16, z: s * 0.555, n: 4 },
      { x: 0.0, y: 0.425, w: 0.27, h: 0.185, z: s * 0.545, n: 3.8 }, { x: -0.5, y: 0.39, w: 0.27, h: 0.18, z: s * 0.51, n: 3.4 },
      { x: -1.0, y: 0.32, w: 0.225, h: 0.145, z: s * 0.44, n: 3 }, { x: -1.45, y: 0.25, w: 0.15, h: 0.09, z: s * 0.36, n: 2.6 }, { x: -1.8, y: 0.21, w: 0.08, h: 0.045, z: s * 0.3, n: 2.2 },
    ], 32)],
    ['dark', new BoxGeometry(0.03, 0.17, 0.34).translate(0.455, 0.475, s * 0.56)],
    ['paper', plate([[0.3, 0.12], [0.36, 0.12], [0.44, 0.3], [0.37, 0.3]], s * 0.79, 0.014)],
  ]
  part('podRight', pod(1))
  part('podLeft', pod(-1))

  part('floor', [
    ['carbon', panel([
      [1.12, -0.2], [1.02, -0.52], [0.7, -0.74], [0.1, -0.8], [-1.0, -0.78], [-1.24, -0.56], [-2.02, -0.5],
      [-2.02, 0.5], [-1.24, 0.56], [-1.0, 0.78], [0.1, 0.8], [0.7, 0.74], [1.02, 0.52], [1.12, 0.2],
    ], 0.105, 0.035)],
    ['dark', panel([[1.0, -0.15], [-1.7, -0.15], [-1.7, 0.15], [1.0, 0.15]], 0.07, 0.03)],
    ...both(s => [
      ['orange', panel([[0.66, s * 0.755], [0.1, s * 0.81], [-0.98, s * 0.79], [-0.98, s * 0.765], [0.1, s * 0.785], [0.66, s * 0.73]], 0.125, 0.02)],
      ['carbon', plate([[1.1, 0.1], [0.95, 0.3], [0.62, 0.26], [0.6, 0.1]], s * 0.42, 0.014)],
      ['carbon', plate([[-1.65, 0.1], [-2.05, 0.3], [-2.05, 0.1]], s * 0.36, 0.014)],
      ['carbon', plate([[-1.65, 0.1], [-2.05, 0.3], [-2.05, 0.1]], s * 0.16, 0.014)],
    ]),
  ])

  part('rearWing', [
    ['carbon', blade({ x: -1.98, y: 0.86, half: 0.5, chord: 0.3, angle: 0.16, droop: 0.02, thick: 0.034 })],
    ['orange', blade({ x: -2.24, y: 0.93, half: 0.5, chord: 0.17, angle: 0.62, thick: 0.026 })],
    ['carbon', blade({ x: -2.02, y: 0.42, half: 0.4, chord: 0.17, angle: 0.3 })],
    ['carbon', plate([[-2.0, 0.44], [-2.1, 0.44], [-2.16, 0.86], [-2.05, 0.88]], 0, 0.026)],
    ['orange', new BoxGeometry(0.03, 0.09, 0.07).translate(-2.3, 0.33, 0)],
    ...both(s => [
      ['orange', plate([[-1.86, 0.62], [-1.92, 0.98], [-2.4, 1.08], [-2.42, 0.62], [-2.3, 0.48]], s * 0.505, 0.02)],
      ['paper', decal(N, -2.15, 0.8, s * 0.518, 0.2, s)],
      ['dark', decal(CHEVRON, -2.15, 0.8, s * 0.518, 0.2, s)],
      ['carbon', plate([[-1.92, 0.3], [-1.9, 0.62], [-2.32, 0.5], [-2.12, 0.28]], s * 0.46, 0.018)],
    ]),
  ])

  const pipes = both(s => [
    ['orange', tube([[-0.62, 0.46, s * 0.2], [-0.85, 0.52, s * 0.31], [-1.25, 0.46, s * 0.27], [-1.7, 0.42, s * 0.1], [-2.1, 0.43, 0]], 0.03, 30)],
    ['metal', tube([[-0.74, 0.38, s * 0.2], [-0.95, 0.44, s * 0.33], [-1.3, 0.4, s * 0.27], [-1.66, 0.4, s * 0.1]], 0.022, 30)],
    // Radiators, hidden inside the sidepods until those move.
    ['metal', new BoxGeometry(0.5, 0.045, 0.3).rotateZ(0.32).translate(0.0, 0.36, s * 0.5)],
    ['carbon', new BoxGeometry(0.54, 0.02, 0.34).rotateZ(0.32).translate(0.0, 0.33, s * 0.5)],
    ['metal', new BoxGeometry(0.4, 0.08, 0.1).rotateX(s * 0.7).translate(-0.86, 0.6, s * 0.13)],
    ['carbon', rod([-1.35, 0.42, s * 0.12], [REAR, 0.48, s * 0.66], 0.014, 2)],
    ['carbon', rod([-1.85, 0.42, s * 0.08], [REAR, 0.48, s * 0.66], 0.014, 2)],
    ['carbon', rod([-1.35, 0.24, s * 0.12], [REAR, 0.2, s * 0.66], 0.014, 2)],
    ['carbon', rod([-1.85, 0.26, s * 0.08], [REAR, 0.2, s * 0.66], 0.014, 2)],
    ['metal', rod([REAR, 0.35, s * 0.08], [REAR, 0.36, s * 0.66], 0.022)],
  ])
  part('engine', [
    ['carbon', new BoxGeometry(0.34, 0.34, 0.44).translate(-0.5, 0.36, 0)],
    ['orange', new BoxGeometry(0.2, 0.07, 0.3).translate(-0.5, 0.57, 0)],
    ['metal', new BoxGeometry(0.62, 0.26, 0.28).translate(-0.98, 0.36, 0)],
    ...[-0.76, -0.98, -1.2].flatMap(x => both(s => [
      ['metal', new CylinderGeometry(0.052, 0.052, 0.12, 14).rotateX(s * 0.7).translate(x, 0.52, s * 0.15)],
      ['orange', tube([[x, 0.56, s * 0.18], [x - 0.02, 0.66, s * 0.08], [x - 0.04, 0.68, 0]], 0.014, 10)],
    ])),
    ['carbon', loft([{ x: -1.28, y: 0.36, w: 0.15, h: 0.16 }, { x: -1.6, y: 0.36, w: 0.11, h: 0.12 }, { x: -2.05, y: 0.36, w: 0.06, h: 0.07 }], 18, 3)],
    ['metal', new CylinderGeometry(0.1, 0.1, 0.12, 24).rotateZ(Math.PI / 2).translate(-1.34, 0.62, 0)],
    ['metal', tube([[-1.36, 0.6, 0], [-1.7, 0.5, 0], [-2.2, 0.44, 0]], 0.05, 20)],
    ...pipes,
  ])

  const wheel = (name: PartName, x: number, s: 1 | -1, width: number) => {
    const r = 0.36
    const h = width / 2
    const profile = [[0.235, -h + 0.02], [0.25, -h], [0.33, -h + 0.004], [r - 0.006, -h + 0.03], [r, -h + 0.06], [r, h - 0.06], [r - 0.006, h - 0.03], [0.33, h - 0.004], [0.25, h], [0.235, h - 0.02]]
    const spin = new Group()
    const turn = new Group()
    const group = part(name, [])
    const ring = (from: number, to: number, z: number) =>
      new LatheGeometry([new Vector2(from, 0), new Vector2(to, 0)], 48).rotateX(Math.PI / 2).translate(0, 0, z)
    const spokes = Array.from({ length: 5 }, (_, i): [MatName, BufferGeometry] =>
      ['orange', new BoxGeometry(0.1, 0.018, 0.012).translate(0.155, 0, s * (h - 0.028)).rotateZ((i / 5) * Math.PI * 2)])
    build(spin, [
      ['rubber', new LatheGeometry(profile.map(([a, b]) => new Vector2(a, b)), 48).rotateX(Math.PI / 2)],
      ['carbon', new CylinderGeometry(0.238, 0.238, width - 0.07, 40).rotateX(Math.PI / 2)],
      ['metal', new CylinderGeometry(0.035, 0.035, width - 0.02, 12).rotateX(Math.PI / 2)],
      ...spokes,
    ])
    const stripe = new Mesh(ring(0.282, 0.306, s * (h + 0.0025)), mats.fin)
    stripe.material = mats.fin
    spin.add(stripe)
    turn.add(spin)
    turn.position.set(x, r, s * (0.98 - h))
    group.add(turn)
    spinners.push(spin)
    if (x > 0) steerers.push(turn)
  }
  mats.fin.color.set(GLOSS)
  wheel('wheelFR', FRONT, 1, 0.3)
  wheel('wheelFL', FRONT, -1, 0.3)
  wheel('wheelRR', REAR, 1, 0.38)
  wheel('wheelRL', REAR, -1, 0.38)

  return { root, parts, spinners, steerers, flap }
}
