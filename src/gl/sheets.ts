import {
  AdditiveBlending, CanvasTexture, Color, Group, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  PlaneGeometry, Raycaster, ShaderMaterial, Vector2, Vector3, type BufferGeometry, type PerspectiveCamera, type Texture,
} from 'three'
import { hand, view } from './view'

/** One small app three times over: drawn, written, live. The same boxes sit in the same places on all of them. */
export const SHEET = { w: 6.6, d: 4.5, thick: 0.17, top: 3.3 }
const ORANGE = '#FF4D2E'
const PAPER = '#F5F5F0'
const BLACK = '#0A0A0B'
const W = 1320
const H = 900
type Kind = 'design' | 'build' | 'ship'
const kinds: Kind[] = ['design', 'build', 'ship']
const names = { design: 'Design', build: 'Build', ship: 'Ship' }

type Box = [x: number, y: number, w: number, h: number]
const side: Box = [44, 44, 210, 626]
const title: Box = [296, 44, 560, 74]
const chart: Box = [296, 160, 980, 300]
const cards: Box[] = [[296, 502, 300, 168], [636, 502, 300, 168]]
const button: Box = [976, 502, 300, 168]
const bars = [0.34, 0.5, 0.42, 0.66, 0.58, 0.8, 0.7, 0.95]

const code = [
  [['export function ', 1], ['Quote', 2], ['({ job }) {', 0]],
  [['  const ', 1], ['rates = ', 0], ['useRates', 2], ['(job.city)', 0]],
  [['  const ', 1], ['total = ', 0], ['price', 2], ['(job, rates)', 0]],
  [],
  [['  return ', 1], ['(', 0]],
  [['    <', 0], ['Page', 2], [' title=', 0], ['"Your quote"', 3], ['>', 0]],
  [['      <', 0], ['Chart', 2], [' data={total} />', 0]],
  [['      <', 0], ['Button', 2], [' onClick={send}>', 0]],
  [['        Send it', 3]],
  [['      </', 0], ['Button', 2], ['>', 0]],
  [['    </', 0], ['Page', 2], ['>', 0]],
  [['  )', 0]],
] as [string, number][][]

function draw(kind: Kind) {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const c = canvas.getContext('2d')!
  const box = ([x, y, w, h]: Box, r = 18) => { c.beginPath(); c.roundRect(x, y, w, h, r) }
  const fill = (b: Box, color: string, r?: number) => { c.fillStyle = color; box(b, r); c.fill() }
  const text = (s: string, x: number, y: number, px: number, color: string, font = `800 ${px}px "Anybody Variable", "Arial Black", sans-serif`) => {
    c.font = font
    c.fillStyle = color
    c.fillText(s, x, y)
  }
  c.fillStyle = { design: PAPER, build: '#151517', ship: ORANGE }[kind]
  c.fillRect(0, 0, W, H)

  if (kind === 'ship') {
    fill(side, BLACK)
    fill([76, 80, 146, 26], ORANGE, 8)
    for (let i = 0; i < 5; i++) fill([76, 156 + i * 58, i % 2 ? 104 : 132, 18], i ? '#77777D' : PAPER, 8)
    text('Your quote', title[0], 108, 78, BLACK)
    const step = chart[2] / bars.length
    bars.forEach((v, i) => fill([chart[0] + i * step, chart[1] + chart[3] * (1 - v), step - 22, chart[3] * v], i === bars.length - 1 ? PAPER : BLACK, 10))
    cards.forEach((b, i) => {
      fill(b, BLACK)
      fill([b[0] + 28, b[1] + 34, 120, 18], '#77777D', 8)
      fill([b[0] + 28, b[1] + 84, i ? 170 : 220, 44], PAPER, 10)
    })
    fill(button, PAPER)
    text('Send it', button[0] + 46, button[1] + 104, 56, BLACK)
  }
  if (kind === 'design') {
    c.fillStyle = '#C9C9C3'
    for (let x = 44; x < W; x += 44) for (let y = 44; y < H - 170; y += 44) c.fillRect(x - 1.5, y - 1.5, 3, 3)
    c.lineWidth = 6
    c.strokeStyle = BLACK
    for (const b of [side, chart, ...cards]) { box(b); c.stroke() }
    c.lineWidth = 4
    // A picture goes here, says every wireframe.
    c.beginPath()
    c.moveTo(chart[0] + 8, chart[1] + 8); c.lineTo(chart[0] + chart[2] - 8, chart[1] + chart[3] - 8)
    c.moveTo(chart[0] + chart[2] - 8, chart[1] + 8); c.lineTo(chart[0] + 8, chart[1] + chart[3] - 8)
    c.stroke()
    fill([title[0], title[1] + 12, 430, 22], BLACK, 8)
    fill([title[0], title[1] + 48, 270, 14], '#8D8D92', 7)
    for (let i = 0; i < 5; i++) fill([76, 90 + i * 58, i % 2 ? 104 : 140, 16], '#8D8D92', 7)
    cards.forEach(b => { fill([b[0] + 28, b[1] + 36, 130, 16], '#8D8D92', 7); fill([b[0] + 28, b[1] + 84, 200, 30], BLACK, 8) })
    // The button is being worked on right now.
    c.strokeStyle = ORANGE
    c.lineWidth = 7
    box(button, 4); c.stroke()
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      c.fillStyle = PAPER
      c.fillRect(button[0] + x * button[2] - 13, button[1] + y * button[3] - 13, 26, 26)
      c.strokeRect(button[0] + x * button[2] - 13, button[1] + y * button[3] - 13, 26, 26)
    }
    text('Send it', button[0] + 46, button[1] + 104, 56, ORANGE)
  }
  if (kind === 'build') {
    const tint = ['#F5F5F0', '#FF7A5E', '#FF4D2E', '#BDBDB6']
    const mono = '600 41px ui-monospace, "SF Mono", Menlo, Consolas, monospace'
    code.forEach((line, i) => {
      const y = 92 + i * 53
      text(String(i + 1).padStart(2), 40, y, 41, '#55545A', mono)
      let x = 128
      line.forEach(([s, t]) => { text(s, x, y, 41, tint[t], mono); x += c.measureText(s).width })
    })
  }
  const ink = { design: BLACK, build: PAPER, ship: BLACK }[kind]
  fill([44, 726, W - 88, 5], ink, 2)
  text(names[kind], 44, 850, 122, ink)
  c.textAlign = 'right'
  text(String(kinds.indexOf(kind) + 1), W - 44, 850, 122, ink)
  return canvas
}

/** What the portrait's points settle into: everything dark on the finished screen. */
export const appPrint = () => draw('ship')

const vertex = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const fragment = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uBase;
uniform vec2 uSize;
uniform float uInk;
uniform float uDim;
varying vec2 vUv;
void main(){
  vec2 q = abs(vUv - 0.5) * uSize - uSize * 0.5 + 0.2;
  if (length(max(q, 0.0)) > 0.2) discard;
  gl_FragColor = vec4(mix(uBase, texture2D(uMap, vUv).rgb, uInk) * uDim, 1.0);
}`

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/** `slab` makes a rounded block; `key` is where the stack stands, and the size of the button it folds into. */
export function buildSheets(slab: (w: number, d: number, h: number, r: number) => BufferGeometry, key: { x: number; z: number; size: number; top: number }, glowMap: Texture) {
  const root = new Group()
  root.position.set(key.x, 0, key.z)
  const plane = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const solid = slab(SHEET.w, SHEET.d, SHEET.thick, 0.26)
  const glow = new Mesh(plane, new MeshBasicMaterial({ map: glowMap, color: ORANGE, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }))
  glow.scale.set(SHEET.w * 2, 1, SHEET.d * 2.2)
  glow.position.y = 0.05
  root.add(glow)

  const sheets = kinds.map((kind, i) => {
    const map = new CanvasTexture(draw(kind))
    map.minFilter = LinearMipmapLinearFilter
    map.magFilter = LinearFilter
    map.anisotropy = 8
    const hex = { design: PAPER, build: '#151517', ship: ORANGE }[kind]
    const n = parseInt(hex.slice(1), 16)
    const group = new Group()
    const body = new Mesh(solid, new MeshStandardMaterial({
      color: new Color({ design: '#D9D9D2', build: '#2A2A2E', ship: '#FF5524' }[kind]), roughness: 0.45, envMapIntensity: 0.5,
      emissive: new Color(kind === 'ship' ? '#FF5524' : '#000000'), emissiveIntensity: 0.4,
    }))
    const face = new Mesh(plane, new ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment,
      uniforms: {
        uMap: { value: map }, uBase: { value: new Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255) },
        uSize: { value: new Vector2(SHEET.w, SHEET.d) }, uInk: { value: i === 2 ? 0 : 1 }, uDim: { value: 1 },
      },
    }))
    face.scale.set(SHEET.w - 0.06, 1, SHEET.d - 0.06)
    face.position.y = SHEET.thick + 0.012
    group.add(body, face)
    root.add(group)
    return { group, body, face, out: 0, up: 0 }
  })
  const ray = new Raycaster()
  const at = new Vector2()
  let pick = -1
  let since = 0

  function update(dt: number, camera: PerspectiveCamera, drift: { x: number; y: number }) {
    // Folding up: three sheets press into one block, the shape of the key that takes over from them.
    const fold = smooth(0, 0.62, view.near)
    root.visible = view.near < 0.62 && view.part < 0.01
    if (!root.visible) { if (pick >= 0) choose(-1); since = 0; return }
    const open = smooth(0.35, 1, view.pull) * (1 - fold)
    const ready = view.pull > 0.97 && view.near < 0.03

    let want = -1
    if (ready) {
      since += dt
      if (hand.sheet >= 0) want = hand.sheet
      else if (hand.over) {
        ray.setFromCamera(at.set(hand.x * 2 - 1, 1 - hand.y * 2), camera)
        const seen = ray.intersectObjects(sheets.map(s => s.body), false)[0]?.object
        want = sheets.findIndex(s => s.body === seen)
        // Sliding out can carry a sheet from under the mouse; it stays out until the mouse is on another, or off them all.
      }
      if (want >= 0) since = 0
      // Left alone, it tells its own story: draw it, write it, put it live.
      else want = since > 0.6 ? Math.floor((since - 0.6) / 2.2) % 3 : -1
    } else since = 0
    if (want !== pick) choose(want)

    const ease = 1 - Math.exp(-dt * 7)
    const [reach, rise] = camera.aspect > 0.95 ? [1.35, 1.15] : [0.7, 0.62]
    sheets.forEach((s, i) => {
      s.out += ((pick === i ? 1 : 0) - s.out) * ease
      s.up += ((pick >= 0 && i > pick ? 1 : 0) - s.up) * ease
      const below = 2 - i
      const flat = key.top - SHEET.thick * (below + 1)
      const stacked = SHEET.top - SHEET.thick - below * (SHEET.thick + open * 1.02) + s.up * open * rise
      s.group.position.set(
        (below * 0.34 + s.out * 0.8 - s.up * 0.3) * open + drift.x * 0.1 * i * open,
        stacked * (1 - fold) + flat * fold,
        (below * 0.62 + s.out * reach - s.up * 0.55) * open - drift.y * 0.06 * i * open)
      s.group.scale.set(1 + (key.size / SHEET.w - 1) * fold, 1, 1 + (key.size / SHEET.d - 1) * fold)
      const u = s.face.material.uniforms
      u.uDim.value += ((pick < 0 || pick === i || i === 2 ? 1 : 0.8) - u.uDim.value) * ease
      if (view.pull < 0.9 || fold > 0.5) u.uDim.value = 1
      if (i === 2) u.uInk.value = Math.max(0, Math.min(1, (view.toKey - 0.9) / 0.09)) * (1 - smooth(0.35, 0.95, fold))
    })
    glow.material.opacity = 0.2 * open
  }
  function choose(i: number) {
    pick = i
    dispatchEvent(new CustomEvent('sheet', { detail: i }))
  }
  return { root, update, top: sheets[2].face }
}
