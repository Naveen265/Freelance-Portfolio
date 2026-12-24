import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, ExtrudeGeometry, Group,
  InstancedMesh, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D,
  PerspectiveCamera, Plane, PlaneGeometry, Raycaster, Scene, ShaderMaterial, Shape, SRGBColorSpace, Vector2, Vector3, Vector4,
} from 'three'
import { zones } from '../stack'
import { buildSheets, SHEET } from './sheets'
import { hand, KEY as KEY_HIT, view } from './view'

const ORANGE = '#FF4D2E'
const PAPER = '#F5F5F0'
const BLACK = '#0A0A0B'
const GAP = 0.8
const THICK = 0.62
const DECK = 0.16

/** Where each zone sits, in the order the signal visits them: clockwise, then along the bottom. */
const plots = [
  { x: 0, z: 0, w: 10.8 },
  { x: 13.6, z: 0, w: 9.4 },
  { x: 13.6, z: 9.4, w: 9.4 },
  { x: 0, z: 11.7, w: 10.8 },
  { x: 0, z: 18.8, w: 23 },
]
const KEY = { x: -6, z: 4.6, size: 4.4 }
const FACE = KEY.size - 0.7
/** Height of that face above the board. */
const TOP = 1.815

type Placed = { name: string; x: number; z: number; w: number; d: number; zone: number; lead: boolean; arrive: number }

function place() {
  const all: Placed[] = []
  const boxes = zones.map((zone, k) => {
    const plot = plots[k]
    const total = zone.rows.reduce((n, r) => n + r.length, 0)
    let z = plot.z
    let j = 0
    zone.rows.forEach((row, r) => {
      const d = r === 0 ? 2.3 : 1.5
      const share = (plot.w - GAP * (row.length - 1)) / row.reduce((n, c) => n + c.w, 0)
      let x = plot.x
      row.forEach(c => {
        const w = c.w * share
        all.push({ name: c.name, x: x + w / 2, z: z + d / 2, w, d, zone: k, lead: r === 0, arrive: k + 0.42 + (j++ / total) * 0.42 })
        x += w + GAP
      })
      z += d + GAP
    })
    return { x: plot.x + plot.w / 2, z: (plot.z + z - GAP) / 2, w: plot.w, d: z - GAP - plot.z }
  })
  return { all, boxes }
}

function block(w: number, d: number, height: number, radius: number, bevel = 0.05) {
  const s = new Shape()
  const x = w / 2 - bevel
  const y = d / 2 - bevel
  s.moveTo(-x + radius, -y)
  s.lineTo(x - radius, -y).quadraticCurveTo(x, -y, x, -y + radius)
  s.lineTo(x, y - radius).quadraticCurveTo(x, y, x - radius, y)
  s.lineTo(-x + radius, y).quadraticCurveTo(-x, y, -x, y - radius)
  s.lineTo(-x, -y + radius).quadraticCurveTo(-x, -y, -x + radius, -y)
  return new ExtrudeGeometry(s, { depth: height - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 5 })
    .translate(0, 0, bevel).rotateX(-Math.PI / 2)
}

/** The printed name, as a mask: the shader decides the colours so the brand orange stays exact. */
function print(name: string, w: number, d: number, density: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * density)
  canvas.height = Math.round(d * density)
  const c = canvas.getContext('2d')!
  c.fillStyle = '#000'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.fillStyle = '#fff'
  c.textAlign = 'center'
  c.textBaseline = 'alphabetic'
  const font = (px: number) => { c.font = `800 ${px}px "Anybody Variable", "Arial Black", sans-serif` }
  font(100)
  const px = Math.min((canvas.width * 0.82) / c.measureText(name).width * 100, canvas.height * 0.56)
  font(px)
  const m = c.measureText('H')
  c.fillText(name, canvas.width / 2, canvas.height / 2 + m.actualBoundingBoxAscent / 2)
  const t = new CanvasTexture(canvas)
  t.minFilter = LinearMipmapLinearFilter
  t.magFilter = LinearFilter
  t.anisotropy = 8
  return t
}

const faceVertex = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const faceFragment = /* glsl */ `
uniform sampler2D uName;
uniform vec3 uFace;
uniform vec3 uInk;
uniform vec2 uSize;
uniform float uLit;
uniform float uLoose;
uniform float uInked;
varying vec2 vUv;
void main(){
  vec2 q = abs(vUv - 0.5) * uSize - uSize * 0.5 + 0.16;
  float edge = length(max(q, 0.0)) - 0.16;
  if (edge > 0.0) discard;
  float name = texture2D(uName, vUv).r * uInked;
  float on = step(vUv.x * 0.8 + vUv.y * 0.2, uLit * 1.02);
  vec3 off = mix(mix(vec3(0.085, 0.085, 0.092), vec3(0.25, 0.25, 0.265), uLoose), mix(vec3(0.42, 0.42, 0.43), vec3(0.961, 0.961, 0.941), uLoose), name);
  vec3 lit = mix(uFace, uInk, name);
  gl_FragColor = vec4(mix(off, lit, on), 1.0);
}`

/** The empty socket under a chip: an outline and the name, so you can see what goes there. */
const socketFragment = /* glsl */ `
uniform sampler2D uName;
uniform vec2 uSize;
uniform float uHot;
varying vec2 vUv;
void main(){
  vec2 q = abs(vUv - 0.5) * uSize - uSize * 0.5 + 0.16;
  float edge = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.16;
  if (edge > 0.0) discard;
  float ink = max(texture2D(uName, vUv).r * 0.75, step(-0.07, edge));
  gl_FragColor = vec4(mix(vec3(0.055, 0.055, 0.06), mix(vec3(0.24, 0.24, 0.25), vec3(1.0, 0.302, 0.18), uHot), ink), 1.0);
}`

const traceVertex = /* glsl */ `
attribute float aAt;
attribute vec2 aEnds; // the chips this strip joins
uniform float uPlug[CHIPS];
varying float vPower;
varying float vAt;
varying vec3 vWorld;
void main(){
  vAt = aAt;
  vPower = (aEnds.x < -0.5 ? 1.0 : uPlug[int(aEnds.x + 0.5)]) * (aEnds.y < -0.5 ? 1.0 : uPlug[int(aEnds.y + 0.5)]);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`
const traceFragment = /* glsl */ `
uniform float uSignal;
uniform float uTime;
uniform vec4 uTap; // x, z, seconds since the tap
varying float vAt;
varying float vPower;
varying vec3 vWorld;
void main(){
  vec3 dim = vec3(0.17, 0.17, 0.18);
  vec3 orange = vec3(1.0, 0.302, 0.18);
  vec3 paper = vec3(0.961, 0.961, 0.941);
  bool live = vAt > -0.5;
  float on = live ? step(vAt, uSignal) * step(0.5, vPower) : 0.0;
  vec3 c = live ? mix(dim, orange, on) : vec3(0.095, 0.095, 0.102);
  float head = live ? step(uSignal - 0.05, vAt) * on : 0.0;
  float spark = live ? step(0.955, fract(vAt * 3.0 - uTime * 0.32)) * on : 0.0;
  if (head + spark > 0.5) c = paper;
  float ring = distance(vWorld.xz, uTap.xy) - uTap.z * 17.0;
  if (abs(ring) < 0.7 && uTap.z < 2.4) c = live ? paper : orange;
  gl_FragColor = vec4(c, 1.0);
}`

/** A repeatable random, so the board looks the same on every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

export function buildBoard(coarse: boolean) {
  const scene = new Scene()
  scene.background = new Color(BLACK)
  const camera = new PerspectiveCamera(28, 1, 0.5, 220)
  const { all, boxes } = place()
  const random = seeded(265)
  const dummy = new Object3D()

  // Copper. Every strip knows when the signal reaches it; decoration carries -1 and never lights.
  const position: number[] = []
  const at: number[] = []
  const ends: number[] = []
  const chipAt = ([x, z]: [number, number]) => all.findIndex(c => Math.abs(x - c.x) < c.w / 2 && Math.abs(z - c.z) < c.d / 2)
  const strip = (x0: number, z0: number, x1: number, z1: number, a0: number, a1: number, width: number, y = 0.02, from = -1, to = -1) => {
    const l = Math.hypot(x1 - x0, z1 - z0) || 1
    const nx = (-(z1 - z0) / l) * width * 0.5
    const nz = ((x1 - x0) / l) * width * 0.5
    position.push(
      x0 + nx, y, z0 + nz, x0 - nx, y, z0 - nz, x1 + nx, y, z1 + nz,
      x1 + nx, y, z1 + nz, x0 - nx, y, z0 - nz, x1 - nx, y, z1 - nz)
    at.push(a0, a0, a1, a1, a0, a1)
    for (let n = 0; n < 6; n++) ends.push(from, to)
  }
  /** A bundle of parallel tracks through the given corners. */
  const bundle = (points: [number, number][], from: number, to: number, lines: number, pitch = 0.24) => {
    const first = chipAt(points[0])
    const last = chipAt(points[points.length - 1])
    for (let k = 0; k < lines; k++) {
      const off = (k - (lines - 1) / 2) * pitch
      const moved = points.map(([x, z], i) => {
        const a = points[Math.max(0, i - 1)]
        const b = points[Math.min(points.length - 1, i + 1)]
        const before = [x - a[0], z - a[1]]
        const after = [b[0] - x, b[1] - z]
        const unit = ([u, v]: number[]) => { const l = Math.hypot(u, v); return l ? [u / l, v / l] : null }
        const p = unit(before) ?? unit(after)!
        const n = unit(after) ?? p
        const mx = -(p[1] + n[1])
        const mz = p[0] + n[0]
        const s = 2 / Math.max(0.5, mx * mx + mz * mz)
        return [x + mx * s * off, z + mz * s * off]
      })
      const lengths = moved.slice(1).map((p, i) => Math.hypot(p[0] - moved[i][0], p[1] - moved[i][1]))
      const total = lengths.reduce((a, b) => a + b, 0)
      let run = 0
      lengths.forEach((l, i) => {
        const a0 = from + (to - from) * (run / total)
        run += l
        strip(moved[i][0], moved[i][1], moved[i + 1][0], moved[i + 1][1], a0, from + (to - from) * (run / total), 0.085, 0.02, first, last)
      })
    }
  }
  // Between neighbours inside a zone. The chips cover the ends.
  zones.forEach((_, k) => {
    const mine = all.filter(c => c.zone === k)
    mine.forEach(a => mine.forEach(b => {
      const sameRow = Math.abs(a.z - b.z) < 0.01
      if (sameRow && b.x > a.x && b.x - a.x < (a.w + b.w) / 2 + GAP + 0.01) bundle([[a.x, a.z], [b.x, b.z]], a.arrive, b.arrive, a.lead ? 6 : 4)
      const overlap = Math.min(a.x + a.w / 2, b.x + b.w / 2) - Math.max(a.x - a.w / 2, b.x - b.w / 2)
      if (!sameRow && b.z > a.z && b.z - a.z < (a.d + b.d) / 2 + GAP + 0.01 && overlap > 1) {
        const x = Math.max(a.x - a.w / 2, b.x - b.w / 2) + overlap / 2
        bundle([[x, a.z], [x, b.z]], a.arrive, b.arrive, Math.min(7, Math.floor(overlap / 0.42)))
      }
    }))
  })
  // The long way round: key, screens, server, data, cloud, AI.
  bundle([[KEY.x, KEY.z], [-2.4, KEY.z], [-1.2, 3.4], [2, 3.4]], 0.02, 0.42, 7)
  bundle([[9, 1.1], [15, 1.1]], 0.9, 1.42, 7)
  bundle([[18.3, 6], [18.3, 11]], 1.9, 2.42, 8)
  bundle([[15, 13], [12.8, 13], [11.6, 14.1], [9, 14.1]], 2.9, 3.42, 7)
  bundle([[4, 15.6], [4, 19.6]], 3.9, 4.42, 7)
  // Decoration: dead tracks that wander off at right angles and 45 degrees.
  const inside = (x: number, z: number, pad: number) =>
    all.some(c => Math.abs(x - c.x) < c.w / 2 + pad && Math.abs(z - c.z) < c.d / 2 + pad)
    || (Math.abs(x - KEY.x) < KEY.size / 2 + pad && Math.abs(z - KEY.z) < KEY.size / 2 + pad)
  const vias: [number, number][] = []
  for (let k = 0; k < (coarse ? 90 : 170); k++) {
    let x = -11 + random() * 40
    let z = -7 + random() * 35
    let turn = Math.floor(random() * 4) * 2
    vias.push([x, z])
    for (let s = 0; s < 3; s++) {
      const l = 1 + random() * 4
      const nx = x + Math.cos((turn * Math.PI) / 4) * l
      const nz = z + Math.sin((turn * Math.PI) / 4) * l
      strip(x, z, nx, nz, -1, -1, 0.07, 0.01)
      x = nx
      z = nz
      turn += random() < 0.5 ? 1 : -1
    }
    vias.push([x, z])
  }
  const copper = new BufferGeometry()
  copper.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  copper.setAttribute('aAt', new BufferAttribute(new Float32Array(at), 1))
  copper.setAttribute('aEnds', new BufferAttribute(new Float32Array(ends), 2))
  const plug = new Float32Array(all.length).fill(1)
  const traces = new Mesh(copper, new ShaderMaterial({
    defines: { CHIPS: all.length },
    vertexShader: traceVertex, fragmentShader: traceFragment, side: DoubleSide,
    uniforms: { uPlug: { value: plug }, uSignal: { value: 0 }, uTime: { value: 0 }, uTap: { value: new Vector4(0, 0, 9, 0) } },
  }))
  traces.frustumCulled = false
  scene.add(traces)

  const box = new BoxGeometry()
  const scatter = (spots: { x: number; z: number; sx: number; sy: number; sz: number }[], color: string, rough = 0.45, metal = 0) => {
    const mesh = new InstancedMesh(box, new MeshStandardMaterial({ color, roughness: rough, metalness: metal, envMapIntensity: 0.6 }), spots.length)
    spots.forEach((s, i) => {
      dummy.position.set(s.x, s.sy / 2, s.z)
      dummy.scale.set(s.sx, s.sy, s.sz)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    })
    mesh.frustumCulled = false
    scene.add(mesh)
  }
  scatter(vias.map(([x, z]) => ({ x, z, sx: 0.2, sy: 0.03, sz: 0.2 })), '#2C2C30')
  // Legs under each chip, and the small parts that fill a real board.
  const legs: { x: number; z: number; sx: number; sy: number; sz: number }[] = []
  all.forEach(c => {
    const n = Math.floor((c.w - 0.5) / 0.36)
    for (let i = 0; i < n; i++) {
      const x = c.x + (i - (n - 1) / 2) * 0.36
      for (const s of [-1, 1]) legs.push({ x, z: c.z + s * (c.d / 2 + 0.05), sx: 0.15, sy: 0.2, sz: 0.3 })
    }
  })
  scatter(legs, '#8A8A8C', 0.35, 0.5)
  const bits = Array.from({ length: 900 }, () => ({ x: -11 + random() * 39, z: -6 + random() * 33 }))
    .filter(b => !inside(b.x, b.z, 0.55) && !(b.x > -4 && b.x < 24 && b.z > -0.5 && b.z < 21.5))
    .slice(0, coarse ? 90 : 170)
    .map(b => { const long = random() < 0.5; return { ...b, sx: long ? 0.62 : 0.3, sy: 0.18 + random() * 0.2, sz: long ? 0.3 : 0.62 } })
  scatter(bits, '#232327', 0.4)
  scatter(bits.flatMap(b => [-1, 1].map(s => {
    const long = b.sx > b.sz
    return { x: b.x + (long ? s * 0.27 : 0), z: b.z + (long ? 0 : s * 0.27), sx: long ? 0.12 : 0.32, sy: b.sy + 0.02, sz: long ? 0.32 : 0.12 }
  })), '#77777A', 0.4, 0.4)

  const glowCanvas = document.createElement('canvas')
  glowCanvas.width = glowCanvas.height = 128
  const g = glowCanvas.getContext('2d')!
  // Safari has no canvas blur, so this is the shadow of a square drawn out of sight.
  g.fillStyle = g.shadowColor = '#fff'
  g.shadowBlur = 34
  g.shadowOffsetX = 200
  g.fillRect(34 - 200, 34, 60, 60)
  const glowMap = new CanvasTexture(glowCanvas)
  glowMap.colorSpace = SRGBColorSpace

  const flat = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const density = coarse ? 74 : 112
  const face = (name: string, w: number, d: number, bg: string, ink: string) => {
    const linear = (hex: string) => { const n = parseInt(hex.slice(1), 16); return new Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255) }
    return new Mesh(flat, new ShaderMaterial({
      vertexShader: faceVertex, fragmentShader: faceFragment,
      uniforms: {
        uName: { value: print(name, w, d, density) }, uFace: { value: linear(bg) }, uInk: { value: linear(ink) },
        uSize: { value: new Vector2(w, d) }, uLit: { value: 0 }, uLoose: { value: 0 }, uInked: { value: 1 },
      },
    }))
  }
  const dark = new Color('#1A1A1D')
  const unplugged = new Color('#6A6A70')
  const chips = all.map(c => {
    const group = new Group()
    group.position.set(c.x, DECK, c.z)
    const body = new Mesh(block(c.w, c.d, THICK, 0.16), new MeshStandardMaterial({ color: dark, roughness: 0.42, envMapIntensity: 0.55 }))
    const top = face(c.name, c.w - 0.12, c.d - 0.12, c.lead ? ORANGE : PAPER, BLACK)
    top.scale.set(c.w - 0.12, 1, c.d - 0.12)
    top.position.y = THICK + 0.012
    const glow = new Mesh(flat, new MeshBasicMaterial({ map: glowMap, color: ORANGE, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }))
    glow.scale.set(c.w * 2.05, 1, c.d * 2.05)
    glow.position.set(c.x, 0.03, c.z)
    const socket = new Mesh(flat, new ShaderMaterial({
      vertexShader: faceVertex, fragmentShader: socketFragment,
      uniforms: { uName: top.material.uniforms.uName, uSize: { value: new Vector2(c.w, c.d) }, uHot: { value: 0 } },
    }))
    socket.scale.set(c.w, 1, c.d)
    socket.position.set(c.x, 0.045, c.z)
    group.add(body, top)
    scene.add(group, glow, socket)
    return {
      ...c, group, body, top: top.material, glow: glow.material, socket: socket.material,
      side: new Color(c.lead ? '#C8421A' : '#A9A9A4'),
      state: 'home' as 'home' | 'held' | 'free' | 'back', wait: 0, tilt: 0, power: 1, lift: 0,
      at: new Vector3(c.x, DECK, c.z), v: new Vector3(), a: 0, va: 0,
    }
  })
  const bodies = chips.map(c => c.body)

  const key = new Group()
  const cap = new Mesh(block(KEY.size, KEY.size, 1.3, 0.55, 0.16), new MeshStandardMaterial({ color: '#FF5524', emissive: '#FF5524', emissiveIntensity: 0.4, roughness: 0.4, envMapIntensity: 0.5 }))
  const label = face('Tap', FACE, FACE, ORANGE, BLACK)
  label.material.uniforms.uLit.value = 1
  label.scale.set(FACE, 1, FACE)
  label.position.y = 1.315
  key.add(cap, label)
  key.position.set(KEY.x, 0.5, KEY.z)
  const well = new Mesh(block(KEY.size + 0.7, KEY.size + 0.7, 0.5, 0.6), new MeshStandardMaterial({ color: '#1A1A1D', roughness: 0.5, envMapIntensity: 0.5 }))
  well.position.set(KEY.x, 0, KEY.z)
  scene.add(key, well)
  const sheets = buildSheets((w, d, h, r) => block(w, d, h, r, 0.05), { x: KEY.x, z: KEY.z, size: KEY.size, top: TOP }, glowMap)
  scene.add(sheets.root)

  // Camera stops: the key, the five zones, then everything.
  const stops = [
    { x: KEY.x + 0.6, z: KEY.z, w: 9.5, d: 6.5, pitch: 0.72, yaw: -0.42 },
    ...boxes.map((b, i) => ({ ...b, z: i === 4 ? b.z - 4.5 : b.z, pitch: i === 4 ? 0.86 : 0.98, yaw: [-0.2, 0.16, 0.2, -0.16, 0][i] })),
    { x: 8.4, z: 10.3, w: 30, d: 22, pitch: 1.06, yaw: -0.08 },
  ]
  /** Beside the introduction: the three sheets, turned the other way. */
  const beside = { x: KEY.x + 0.35, z: KEY.z + 0.7, w: 9.4, d: 8.4, pitch: 0.8, yaw: 0.5 }
  /** Where the finished screen is on the visitor's, and how big next to when it filled it. */
  const spot = { x: 0, y: 0, scale: 1 }
  const toScreen = new Matrix4()
  const corner = new Vector3()
  const now = { x: 0, y: 0.3, z: 0, pitch: 1, yaw: 0, distance: 30 }
  const look = new Vector3()
  const ray = new Raycaster()
  const HOVER = 2.6
  const deck = new Plane(new Vector3(0, 1, 0), -(HOVER + THICK))
  const hit = new Vector3()
  const ndc = new Vector2()
  let tapAge = 9
  let room = 0.486
  let roomAll = 0.44
  let push = 0
  const grip = new Vector3()
  const ripple = (x: number, z: number) => { tapAge = 0; traces.material.uniforms.uTap.value.set(x, z, 0, 0) }
  const aimAt = (x: number, y: number) => ray.setFromCamera(ndc.set(x * 2 - 1, 1 - y * 2), camera)

  hand.hit = (x, y) => {
    if (view.board < 0.5 || view.pull < 0.95) return -1
    aimAt(x, y)
    const seen = ray.intersectObjects(view.near > 0.7 ? [...bodies, cap] : bodies, false)[0]?.object
    if (seen === cap) return KEY_HIT
    const i = bodies.indexOf(seen as (typeof bodies)[number])
    return i >= 0 && view.signal > chips[i].arrive ? i : -1
  }
  hand.grab = i => {
    if (i === KEY_HIT) { push = 1; ripple(KEY.x, KEY.z); return }
    const c = chips[i]
    aimAt(hand.x, hand.y)
    if (ray.ray.intersectPlane(deck, hit)) grip.set(c.at.x - hit.x, 0, c.at.z - hit.z)
    c.state = 'held'
    c.v.set(0, 0, 0)
    hand.held = i
  }
  hand.drop = () => {
    const c = chips[hand.held]
    hand.held = -1
    if (!c) return
    // Close enough to its socket and it finds its own way in.
    const near = Math.hypot(c.at.x - c.x, c.at.z - c.z) < 2.6 && c.v.length() < 22
    c.state = near ? 'back' : 'free'
    c.wait = 0
    c.tilt = (Math.random() - 0.5) * 0.3
    c.v.clampLength(0, 34)
    c.va = near ? 0 : c.v.x * 0.09
  }
  hand.scatter = () => {
    ripple(8.6, 10)
    chips.forEach(c => {
      const out = Math.random() * Math.PI * 2
      const speed = 5 + Math.random() * 13
      Object.assign(c, { state: 'free', tilt: (Math.random() - 0.5) * 0.36, va: (Math.random() - 0.5) * 16 })
      c.v.set(Math.cos(out) * speed, 13 + Math.random() * 11, Math.sin(out) * speed)
    })
  }
  hand.gather = () => {
    let n = 0
    chips.forEach(c => { if (c.state !== 'home') Object.assign(c, { state: 'back', wait: n++ * 0.045 }) })
  }

  /** How far, and which way, `a` has to move to stop overlapping `b` on the board. Both are turned rectangles. */
  const apart = new Vector2()
  type Tile = { at: Vector3; w: number; d: number; a: number }
  function overlap(a: Tile, b: Tile, gap: number) {
    const dx = a.at.x - b.at.x
    const dz = a.at.z - b.at.z
    if (Math.hypot(dx, dz) > (Math.hypot(a.w, a.d) + Math.hypot(b.w, b.d)) / 2 + gap) return 0
    let least = Infinity
    for (const angle of [a.a, a.a + Math.PI / 2, b.a, b.a + Math.PI / 2]) {
      const ux = Math.cos(angle)
      const uz = Math.sin(angle)
      const reach = (t: Tile) =>
        (Math.abs(Math.cos(t.a) * ux + Math.sin(t.a) * uz) * t.w + Math.abs(Math.cos(t.a) * uz - Math.sin(t.a) * ux) * t.d) / 2
      const along = dx * ux + dz * uz
      const depth = reach(a) + reach(b) + gap - Math.abs(along)
      if (depth <= 0) return 0
      if (depth < least) { least = depth; apart.set(ux, uz).multiplyScalar(along < 0 ? -1 : 1) }
    }
    return least
  }
  /** The part of the board loose chips may lie on: in view, clear of the words and of the key. */
  function keepIn(c: Tile) {
    const stop = stops[Math.round(Math.max(1, view.part))]
    const whole = stop === stops[stops.length - 1]
    const [left, right, up, down] = whole ? [-3.1, 23.9, -2.4, 23.2]
      : [stop.x - stop.w / 2 - 0.6, stop.x + stop.w / 2 + 0.6, stop.z - stop.d / 2 - 1.6, stop.z + stop.d / 2 + 1.6]
    const rx = (Math.abs(Math.cos(c.a)) * c.w + Math.abs(Math.sin(c.a)) * c.d) / 2
    const rz = (Math.abs(Math.sin(c.a)) * c.w + Math.abs(Math.cos(c.a)) * c.d) / 2
    return [Math.max(left + rx, Math.min(right - rx, c.at.x)), Math.max(up + rz, Math.min(down - rz, c.at.z))]
  }
  /** Loose chips that have landed shoulder each other aside, so no name ends up under another chip. */
  function settle(dt: number) {
    const down = chips.filter(c => c.state === 'free' && c.at.y < THICK * 2 + 0.6)
    const give = Math.min(0.5, dt * 14)
    for (let pass = 0; pass < 5; pass++) {
      down.forEach((a, i) => {
        for (let j = i + 1; j < down.length; j++) {
          const b = down[j]
          const depth = overlap(a, b, 0.14)
          if (!depth) continue
          a.at.x += apart.x * depth * give * 0.5
          a.at.z += apart.y * depth * give * 0.5
          b.at.x -= apart.x * depth * give * 0.5
          b.at.z -= apart.y * depth * give * 0.5
        }
      })
      for (const c of down) [c.at.x, c.at.z] = keepIn(c).map((to, k) => { const from = k ? c.at.z : c.at.x; return from + (to - from) * give })
    }
  }

  /** Moves the loose chips. They slide, bounce off the edges and make room for each other. */
  function handle(dt: number) {
    let plugged = 0
    for (const c of chips) {
      if (c.state === 'held') {
        aimAt(hand.x, hand.y)
        if (ray.ray.intersectPlane(deck, hit)) {
          const pull = 1 - Math.exp(-dt * 20)
          const dx = (hit.x + grip.x - c.at.x) * pull
          const dz = (hit.z + grip.z - c.at.z) * pull
          const smooth = Math.min(1, dt * 14)
          c.v.x += (dx / Math.max(dt, 0.004) - c.v.x) * smooth
          c.v.z += (dz / Math.max(dt, 0.004) - c.v.z) * smooth
          c.at.x += dx
          c.at.z += dz
        }
        c.at.y += (HOVER - c.at.y) * (1 - Math.exp(-dt * 13))
        c.a *= Math.exp(-dt * 9)
      } else if (c.state === 'free') {
        // Chips in their sockets hold a loose one up; loose ones push each other aside in settle().
        let floor = DECK
        for (const o of chips) if (o.state === 'home' && overlap(c, o, -0.1)) floor = Math.max(floor, o.at.y + o.lift + THICK)
        c.v.y -= 46 * dt
        c.at.addScaledVector(c.v, dt)
        const landed = c.at.y <= floor
        if (landed) {
          c.at.y += (floor - c.at.y) * Math.min(1, dt * 30)
          c.v.y = c.v.y < -5 ? -c.v.y * 0.32 : 0
          const drag = Math.exp(-dt * 4.2)
          c.v.x *= drag
          c.v.z *= drag
        }
        // It comes to rest nearly straight, the right way up.
        c.a += c.va * dt
        c.va *= Math.exp(-dt * (landed ? 9 : 1.2))
        c.a = Math.atan2(Math.sin(c.a), Math.cos(c.a))
        c.a += (c.tilt - c.a) * (1 - Math.exp(-dt * (landed ? 9 : 2.5)))
        const [x, z] = keepIn(c)
        if (x !== c.at.x) c.v.x = Math.sign(x - c.at.x) * Math.abs(c.v.x) * 0.55
        if (z !== c.at.z) c.v.z = Math.sign(z - c.at.z) * Math.abs(c.v.z) * 0.55
        c.at.x += (x - c.at.x) * Math.min(1, dt * 9)
        c.at.z += (z - c.at.z) * Math.min(1, dt * 9)
      } else if (c.state === 'back' && (c.wait -= dt) <= 0) {
        const near = 1 - Math.exp(-dt * 11)
        c.at.x += (c.x - c.at.x) * near
        c.at.z += (c.z - c.at.z) * near
        c.a = Math.atan2(Math.sin(c.a), Math.cos(c.a)) * (1 - near)
        const gap = Math.hypot(c.x - c.at.x, c.z - c.at.z)
        c.at.y += ((gap > 0.25 ? 1.7 : DECK) - c.at.y) * (1 - Math.exp(-dt * 16))
        if (gap < 0.03 && c.at.y < DECK + 0.04) {
          c.at.set(c.x, DECK, c.z)
          c.a = c.va = 0
          c.v.set(0, 0, 0)
          c.state = 'home'
          if (!chips.some(o => o.state === 'back')) ripple(c.x, c.z)
        }
      }
      if (c.state === 'home') plugged++
    }
    settle(dt)
    if (plugged !== hand.plugged) {
      hand.plugged = plugged
      dispatchEvent(new Event('plugged'))
    }
  }
  /** Everything back in place, for when the board is off screen. */
  function tidy() {
    if (hand.plugged === chips.length || hand.held >= 0) return
    chips.forEach(c => { c.state = 'home'; c.at.set(c.x, DECK, c.z); c.a = 0 })
    handle(0)
  }
  let pressed = false

  /** How far back the camera has to stand for a stop to fill its share of the screen. */
  const distanceTo = (s: (typeof stops)[number], aspect: number, wide: boolean, last: boolean, share = 0.42) => {
    const half = Math.tan((camera.fov * Math.PI) / 360)
    const across = (wide ? 0.52 : 0.92) * aspect
    const down = wide ? (last ? 0.84 : 0.74) : last ? roomAll - 0.08 : share
    return Math.max(s.w / 2 / (half * across), (s.d * Math.sin(s.pitch)) / 2 / (half * down)) + (s.d * Math.cos(s.pitch)) / 2
  }

  /** How much of the finished app, top to bottom, the hero looks at. */
  const seenTall = (aspect: number) => Math.min(SHEET.d * 0.94, (SHEET.w * 0.94) / aspect)

  function update(time: number, dt: number, width: number, height: number, drift: { x: number; y: number }) {
    const aspect = width / height
    const wide = aspect > 0.95
    const k = Math.max(0, Math.min(stops.length - 1, view.part))
    const i = Math.min(stops.length - 2, Math.floor(k))
    const f = k - i
    const a = stops[i]
    const b = stops[i + 1]
    const mix = (u: number, v: number) => u + (v - u) * f
    now.x = mix(a.x, b.x)
    now.z = mix(a.z, b.z)
    now.pitch = mix(a.pitch, b.pitch) - Math.sin(Math.PI * f) * 0.1 - drift.y * 0.025
    now.yaw = mix(a.yaw, b.yaw) + drift.x * 0.05
    now.distance = mix(distanceTo(a, aspect, wide, i === stops.length - 1), distanceTo(b, aspect, wide, i + 1 === stops.length - 1))
    now.y = 0.3
    const pull = view.pull
    if (k === 0 && view.near < 1) {
      const n = view.near
      const far = distanceTo(beside, aspect, wide, false, (room - 0.08) * 0.78)
      // It starts so close, and so square on, that the finished app is the whole screen.
      const close = seenTall(aspect) / (2 * Math.tan((camera.fov * Math.PI) / 360))
      const tip = pull * pull * (3 - 2 * pull)
      const ease = (from: number, u: number, v: number) => { const m = from + (u - from) * tip; return m + (v - m) * n }
      now.x = ease(KEY.x, beside.x, now.x)
      now.y = ease(SHEET.top, 1.7, 0.3)
      now.z = ease(KEY.z, beside.z, now.z)
      now.pitch = ease(1.5, beside.pitch - drift.y * 0.05, now.pitch)
      now.yaw = ease(0, beside.yaw + drift.x * 0.12, now.yaw)
      now.distance = close * (far / close) ** pull * (1 - n) + now.distance * n
    }
    look.set(now.x, now.y, now.z)
    camera.aspect = aspect
    camera.position.set(
      look.x + Math.sin(now.yaw) * Math.cos(now.pitch) * now.distance,
      look.y + Math.sin(now.pitch) * now.distance,
      look.z + Math.cos(now.yaw) * Math.cos(now.pitch) * now.distance)
    camera.lookAt(look)
    // Slide the picture, not the camera, so the words get their half of the screen and nothing skews.
    const last = Math.max(0, Math.min(1, k - (stops.length - 2)))
    const lift = k > 0 ? 0.2 + (0.47 - roomAll / 2 - 0.2) * last : (0.455 - room / 2) * (1 - view.near) + 0.2 * view.near
    camera.setViewOffset(width, height, wide ? -width * 0.215 * pull : 0, (wide ? -height * 0.015 : height * lift) * pull, width, height)
    camera.updateMatrixWorld()
    handle(dt)

    // The key goes down with the scroll, or under a finger, and sends a ripple as it lands.
    push *= Math.exp(-dt * 7)
    key.position.y = 0.5 - Math.max(view.press, push) * 0.62
    if (view.press > 0.95 && !pressed) ripple(KEY.x, KEY.z)
    pressed = view.press > 0.95
    // The key waits out of sight until the sheets have folded into its shape.
    key.visible = well.visible = view.near >= 0.6 || view.part > 0
    label.material.uniforms.uInked.value = view.part > 0 ? 1 : Math.max(0, Math.min(1, (view.near - 0.62) / 0.2))
    sheets.update(dt, camera, drift)
    if (view.toKey < 1) {
      sheets.root.updateMatrixWorld(true)
      toScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(sheets.top.matrixWorld)
      const wideNow = corner.set(0.5, 0, 0).applyMatrix4(toScreen).x
      const tallNow = corner.y
      corner.set(-0.5, 0, 0).applyMatrix4(toScreen)
      const across = Math.hypot((wideNow - corner.x) * aspect, tallNow - corner.y)
      corner.set(0, 0, 0).applyMatrix4(toScreen)
      Object.assign(spot, { x: corner.x, y: corner.y, scale: Math.min(1, (across * seenTall(aspect)) / (2 * SHEET.w)) })
    }

    tapAge += dt
    const u = traces.material.uniforms
    u.uSignal.value = view.signal
    u.uTime.value = time
    u.uTap.value.z = tapAge

    const held = chips[hand.held]
    chips.forEach((c, n) => {
      const home = c.state === 'home'
      const reached = Math.max(0, Math.min(1, (view.signal - c.arrive) / 0.09))
      c.power += ((home ? 1 : 0) - c.power) * Math.min(1, dt * 10)
      if (home && c.power > 0.99) c.power = 1
      plug[n] = home ? 1 : 0
      const lit = reached * c.power
      const ring = Math.abs(Math.hypot(c.x - u.uTap.value.x, c.z - u.uTap.value.y) - tapAge * 17)
      const hop = tapAge < 2.4 ? Math.max(0, 1 - ring / 2.2) * 0.5 : 0
      const rest = !home ? 0 : hand.chip === n ? 0.7 : hop + Math.sin(Math.PI * reached) * 0.55
      c.lift += (rest - c.lift) * Math.min(1, dt * 12)
      c.group.position.set(c.at.x, c.at.y + c.lift, c.at.z)
      const lean = c === held ? 0.016 : 0
      c.group.rotation.set(Math.max(-0.4, Math.min(0.4, c.v.z * lean)), -c.a, Math.max(-0.4, Math.min(0.4, -c.v.x * lean)))
      c.top.uniforms.uLit.value = lit
      c.top.uniforms.uLoose.value = 1 - c.power
      c.body.material.color.lerpColors(dark, unplugged, 1 - c.power).lerp(c.side, lit)
      c.glow.opacity = lit * (hand.chip === n ? 0.6 : 0.26)
      c.socket.uniforms.uHot.value = c === held ? 0.6 + Math.sin(time * 9) * 0.4 : 0
    })
  }

  /** How much of a narrow screen lies above the introduction, and above the list of everything. */
  const frame = (intro: number, all: number) => { room = intro; roomAll = Math.max(0.24, all) }

  /** Where the words begin right now, from the top. */
  const words = () => {
    const last = Math.max(0, Math.min(1, view.part - (stops.length - 2)))
    return view.part > 0 ? 0.49 + (roomAll - 0.49) * last : room + (0.49 - room) * view.near
  }

  return { scene, camera, update, tidy, frame, words, spot, toScreen }
}
