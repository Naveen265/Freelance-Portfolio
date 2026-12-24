import {
  AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DoubleSide, DynamicDrawUsage,
  FogExp2, InstancedMesh, LinearFilter, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Points, PointsMaterial,
  Quaternion, RepeatWrapping, Scene, ShapeGeometry, SRGBColorSpace, Texture, TextureLoader, Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CHEVRON, N } from '../brand'
import { line, stops } from './lap'
import { logoShape } from './logo'

/** Metres per logo unit. */
export const SCALE = 3
export const HALF_WIDTH = 6.5
const count = line.length

const ORANGE = '#FF4D2E'
const PAPER = '#F5F5F0'
const BLACK = '#0A0A0B'

const centre = line.map(p => new Vector3((p.x - 73) * SCALE, 0, (p.y - 50) * SCALE))
const tangent = centre.map((_, i) => new Vector3().subVectors(centre[(i + 1) % count], centre[(i + count - 1) % count]).normalize())
/** Signed curvature, positive when the road turns right. */
const bend = tangent.map((t, i) => {
  const next = tangent[(i + 1) % count]
  return (t.x * next.z - t.z * next.x) / centre[i].distanceTo(centre[(i + 1) % count])
})
export const LAP_METRES = centre.reduce((sum, p, i) => sum + p.distanceTo(centre[(i + 1) % count]), 0)

export function pointAt(t: number, out: Vector3) {
  const f = (((t % 1) + 1) % 1) * count
  const i = Math.floor(f) % count
  return out.lerpVectors(centre[i], centre[(i + 1) % count], f - Math.floor(f))
}
export function headingAt(t: number, out: Vector3) {
  const f = (((t % 1) + 1) % 1) * count
  const i = Math.floor(f) % count
  return out.lerpVectors(tangent[i], tangent[(i + 1) % count], f - Math.floor(f)).normalize()
}
export const bendAt = (t: number) => bend[Math.floor((((t % 1) + 1) % 1) * count) % count]

/** Nearest sample to a position, searching out from the last known one. */
export function nearest(x: number, z: number, from: number, reach = 40) {
  let best = from
  let miss = 1e9
  for (let k = -reach; k <= reach; k++) {
    const i = (from + k + count) % count
    const d = (centre[i].x - x) ** 2 + (centre[i].z - z) ** 2
    if (d < miss) { miss = d; best = i }
  }
  return { index: best, distance: Math.sqrt(miss) }
}
export const SAMPLES = count

function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const t = new CanvasTexture(canvas)
  t.colorSpace = SRGBColorSpace
  t.wrapT = t.wrapS = RepeatWrapping
  t.anisotropy = 8
  return t
}

/** A strip that follows the road between two sideways offsets. `keep` can drop stretches of it. */
function ribbon(from: number, to: number, y: number, repeat: number, keep = (_i: number) => true, height = 0) {
  const position: number[] = []
  const uv: number[] = []
  const index: number[] = []
  let run = 0
  for (let i = 0; i <= count; i++) {
    const p = centre[i % count]
    const t = tangent[i % count]
    // Right of travel is (-t.z, t.x) on the ground plane.
    position.push(p.x - t.z * from, y, p.z + t.x * from, p.x - t.z * to, y + height, p.z + t.x * to)
    uv.push(0, run / repeat, 1, run / repeat)
    run += LAP_METRES / count
    if (i < count && keep(i)) {
      const a = i * 2
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  g.setIndex(index)
  return g
}

/** 37 pages drawn as the Z in Zetory, since the real site is not public yet. */
function zetoryScreen() {
  const rows = ['XXXXXXXXX', '......XXX', '.....XXX.', '...XXXX..', '..XXX....', '.XXX.....', 'XXX......', 'XXXXXXXXX']
  return canvasTexture(1600, 1000, c => {
    c.fillStyle = ORANGE
    c.fillRect(0, 0, 1600, 1000)
    let k = 0
    rows.forEach((row, r) => [...row].forEach((cell, col) => {
      if (cell !== 'X') return
      const x = 390 + col * 92
      const y = 56 + r * 112
      const dark = k % 5 === 1
      c.fillStyle = dark ? BLACK : PAPER
      c.fillRect(x, y, 84, 103)
      c.fillStyle = dark ? ORANGE : BLACK
      c.fillRect(x + 9, y + 10, 66, [32, 9, 14, 48][k % 4])
      c.fillStyle = dark ? PAPER : BLACK
      c.fillRect(x + 9, y + 66, 52, 7)
      c.fillRect(x + 9, y + 80, 36, 7)
      k++
    }))
  })
}

export type Circuit = ReturnType<typeof buildCircuit>

export function buildCircuit(coarse: boolean) {
  const scene = new Scene()
  const fog = new FogExp2(BLACK, 0.0085)
  scene.fog = fog
  const flat = (o: ConstructorParameters<typeof MeshBasicMaterial>[0]) => new MeshBasicMaterial({ toneMapped: false, ...o })

  // Run-off painted as the logo itself. It is dim from the car and lit once the camera climbs.
  const field = (d: string) => new ShapeGeometry(logoShape(d)).translate(-73, 50, 0).scale(SCALE, SCALE, 1).rotateX(-Math.PI / 2)
  const nPaint = flat({ color: '#202023' })
  const kPaint = flat({ color: '#4A1C0C' })
  const fields = [new Mesh(field(N), nPaint), new Mesh(field(CHEVRON), kPaint)]
  fields.forEach(f => { f.position.y = -0.12; scene.add(f) })
  const lit = [
    { material: nPaint, dim: new Color('#202023'), full: new Color(PAPER) },
    { material: kPaint, dim: new Color('#4A1C0C'), full: new Color(ORANGE) },
  ]

  const asphalt = flat({
    map: canvasTexture(256, 1024, c => {
      c.fillStyle = '#2C2C30'
      c.fillRect(0, 0, 256, 1024)
      for (let i = 0; i < 9000; i++) {
        c.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.07})`
        c.fillRect(Math.random() * 256, Math.random() * 1024, 1 + Math.random(), 2 + Math.random() * 14)
      }
      // Rubbered-in racing line.
      const g = c.createLinearGradient(60, 0, 196, 0)
      g.addColorStop(0, 'rgba(0,0,0,0)')
      g.addColorStop(0.5, 'rgba(0,0,0,0.3)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = g
      c.fillRect(60, 0, 136, 1024)
      c.fillStyle = PAPER
      c.fillRect(4, 0, 6, 1024)
      c.fillRect(246, 0, 6, 1024)
    }),
  })
  scene.add(new Mesh(ribbon(-HALF_WIDTH, HALF_WIDTH, 0, 30), asphalt))

  const near = (i: number, span: number, test: (b: number) => boolean) => {
    for (let k = -span; k <= span; k++) if (test(bend[(i + k + count) % count])) return true
    return false
  }
  const kerb = flat({
    map: canvasTexture(16, 128, c => {
      c.fillStyle = ORANGE
      c.fillRect(0, 0, 16, 64)
      c.fillStyle = PAPER
      c.fillRect(0, 64, 16, 64)
    }),
    side: DoubleSide,
  })
  const curving = (i: number) => near(i, 7, b => Math.abs(b) > 0.012)
  scene.add(new Mesh(ribbon(HALF_WIDTH, HALF_WIDTH + 1.5, 0.02, 4, curving, 0.05), kerb))
  scene.add(new Mesh(ribbon(-HALF_WIDTH - 1.5, -HALF_WIDTH, 0.07, 4, curving, -0.05), kerb))

  // Barriers, wherever there is room between this stretch of road and the next.
  const clear = (offset: number) => (i: number) => {
    if (near(i, 3, b => b * Math.sign(offset) > 0 && b * Math.abs(offset) * Math.sign(offset) * Math.sign(offset) > 0.7)) return false
    const x = centre[i].x - tangent[i].z * offset
    const z = centre[i].z + tangent[i].x * offset
    return centre.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > (Math.abs(offset) - 0.7) ** 2)
  }
  const barrier = flat({
    side: DoubleSide,
    map: canvasTexture(128, 1024, c => {
      c.fillStyle = '#1A1A1D'
      c.fillRect(0, 0, 128, 1024)
      c.fillStyle = PAPER
      c.fillRect(116, 0, 12, 1024)
      c.fillStyle = ORANGE
      c.save()
      c.translate(64, 512)
      c.rotate(Math.PI / 2)
      c.scale(0.66, 0.66)
      c.translate(-118, -50)
      c.fill(new Path2D(CHEVRON))
      c.restore()
    }),
  })
  for (const side of [1, -1]) scene.add(new Mesh(ribbon(side * 12.5, side * 12.5, 0, 14, clear(side * 12.5), 1.15), barrier))

  // Start line and grid slots.
  const grid = canvasTexture(256, 1024, c => {
    c.clearRect(0, 0, 256, 1024)
    for (let x = 0; x < 16; x++) for (let y = 0; y < 3; y++) {
      c.fillStyle = (x + y) % 2 ? PAPER : BLACK
      c.fillRect(x * 16, y * 16, 16, 16)
    }
    c.strokeStyle = PAPER
    c.lineWidth = 5
    for (let i = 0; i < 6; i++) {
      const x = i % 2 ? 148 : 28
      const y = 110 + i * 150
      c.beginPath()
      c.moveTo(x, y + 60); c.lineTo(x, y); c.lineTo(x + 80, y); c.lineTo(x + 80, y + 60)
      c.stroke()
    }
  })
  const pos = new Vector3()
  const dir = new Vector3()
  const basis = (t: number, side: number, y: number, back = 0) => {
    pointAt(t, pos)
    headingAt(t, dir)
    return new Vector3(pos.x - dir.z * side - dir.x * back, y, pos.z + dir.x * side - dir.z * back)
  }
  const face = (from: Vector3, at: Vector3) => new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(at, from, new Vector3(0, 1, 0)))
  const slots = new Mesh(new PlaneGeometry(HALF_WIDTH * 2, 52), flat({ map: grid, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }))
  slots.rotation.set(-Math.PI / 2, 0, Math.atan2(-headingAt(0, dir).x, -dir.z))
  slots.position.copy(basis(0, 0, 0.03, 24))
  scene.add(slots)

  // Start gantry with the five lights from the loader.
  const gantryAt = basis(0.004, 0, 0)
  const gantry = [
    new BoxGeometry(18, 0.9, 0.7).translate(0, 7, 0),
    new BoxGeometry(0.6, 7.4, 0.7).translate(-9, 3.7, 0),
    new BoxGeometry(0.6, 7.4, 0.7).translate(9, 3.7, 0),
  ]
  const lamps = [-2, -1, 0, 1, 2].map(i => new Mesh(
    mergeGeometries([0, 1].map(j => new CylinderGeometry(0.3, 0.3, 0.12, 20).rotateX(Math.PI / 2).translate(i * 1.5, 6.2 - j * 0.78, 0.4).toNonIndexed()))!,
    flat({ color: ORANGE, fog: false })))
  const pods = [-2, -1, 0, 1, 2].map(i => new BoxGeometry(1, 1.75, 0.5).translate(i * 1.5, 5.8, 0.1))
  const start = new Mesh(mergeGeometries([...gantry, ...pods].map(g => g.toNonIndexed()))!, flat({ color: '#26262A' }))
  for (const m of [start, ...lamps]) {
    m.position.copy(gantryAt)
    m.quaternion.copy(face(gantryAt, basis(-0.01, 0, 0)))
    scene.add(m)
  }

  // Floodlight masts down both sides, instanced.
  const masts: [Vector3, Vector3][] = []
  const every = Math.round(26 / (LAP_METRES / count))
  for (let i = 0; i < count; i += every) {
    for (const side of [1, -1]) {
      // Keep the view of each project screen clear.
      if (side > 0 && stops.some(s => Math.abs(s - i / count) * LAP_METRES < 62)) continue
      if (clear(side * 15)(i) && clear(side * 12.5)(i)) masts.push([basis(i / count, side * 15, 0), basis(i / count, 0, 0)])
    }
  }
  const mast = mergeGeometries([
    new CylinderGeometry(0.09, 0.16, 11, 6).translate(0, 5.5, 0),
    new BoxGeometry(2.6, 0.55, 0.2).translate(0, 11, 0),
  ].map(g => g.toNonIndexed()))!
  const bulb = new BoxGeometry(2.4, 0.4, 0.1).translate(0, 10.96, 0.12)
  const poles = new InstancedMesh(mast, flat({ color: '#2A2A2E' }), masts.length)
  const bulbs = new InstancedMesh(bulb, flat({ color: PAPER, fog: false }), masts.length)
  const m4 = new Matrix4()
  masts.forEach(([at, to], i) => {
    m4.compose(at, face(at, to), new Vector3(1, 1, 1))
    poles.setMatrixAt(i, m4)
    bulbs.setMatrixAt(i, m4)
  })
  scene.add(poles, bulbs)
  const halo = canvasTexture(64, 64, c => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    g.addColorStop(0, 'rgba(245,245,240,0.55)')
    g.addColorStop(0.3, 'rgba(245,245,240,0.12)')
    g.addColorStop(1, 'rgba(245,245,240,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  })
  const glowAt = new BufferGeometry().setFromPoints(masts.map(([at]) => new Vector3(at.x, 10.96, at.z)))
  scene.add(new Points(glowAt, new PointsMaterial({ map: halo, size: 13, transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false })))

  // Corner boards: the K of the logo is already the sign a circuit uses for a tight bend.
  const boards: { at: Vector3; to: Vector3; left: boolean }[] = []
  for (let i = 0; i < count; i += 3) {
    const b = bend[i]
    if (Math.abs(b) < 0.03) continue
    const side = b > 0 ? -10.6 : 10.6
    boards.push({ at: basis(i / count, side, 1.5), to: basis(i / count - 0.012, side * 0.2, 1.5), left: b < 0 })
  }
  const chevron = new ShapeGeometry(logoShape(CHEVRON)).translate(-118, 50, 0).scale(0.021, 0.021, 1)
  const signs = new InstancedMesh(chevron, flat({ color: BLACK, side: DoubleSide }), boards.length)
  const backs = new InstancedMesh(new BoxGeometry(2.1, 2.5, 0.08).translate(0, 0, -0.06), flat({ color: ORANGE }), boards.length)
  boards.forEach(({ at, to, left }, i) => {
    const q = face(at, to)
    m4.compose(at, q, new Vector3(1, 1, 1))
    backs.setMatrixAt(i, m4)
    m4.compose(at, q, new Vector3(left ? 1 : -1, 1, 1))
    signs.setMatrixAt(i, m4)
  })
  scene.add(backs, signs)

  // Grandstands, as terraces of lit seats.
  const seats: number[] = []
  const seatColor: number[] = []
  const tones = [new Color(PAPER), new Color(ORANGE), new Color('#5A5A60')]
  for (const [t, side, length] of [[0.985, -1, 90], [0.05, 1, 70], [stops[2] + 0.07, -1, 44], [stops[0] - 0.05, -1, 60]] as const) {
    const n = coarse ? 700 : 1900
    for (let i = 0; i < n; i++) {
      const row = Math.floor(Math.random() * 14)
      const along = (Math.random() - 0.5) * length
      const at = basis(t, side * (21 + row * 1.1), 1.4 + row * 0.75, along)
      seats.push(at.x, at.y + Math.random() * 0.2, at.z)
      const tone = tones[Math.random() < 0.5 ? 2 : Math.random() < 0.55 ? 0 : 1]
      seatColor.push(tone.r, tone.g, tone.b)
    }
  }
  const crowd = new BufferGeometry()
  crowd.setAttribute('position', new BufferAttribute(new Float32Array(seats), 3))
  crowd.setAttribute('color', new BufferAttribute(new Float32Array(seatColor), 3))
  const stands = new Points(crowd, new PointsMaterial({ size: 0.42, vertexColors: true, toneMapped: false }))
  scene.add(stands)

  // One big screen per project.
  const loader = new TextureLoader()
  const picture = (url: string) => {
    const t: Texture = loader.load(url)
    t.colorSpace = SRGBColorSpace
    t.minFilter = LinearFilter
    t.generateMipmaps = false
    t.anisotropy = 8
    return t
  }
  const screens = [
    { map: picture('/work/empire.webp'), ratio: 1800 / 1125 },
    { map: picture('/work/siteledger-dashboard.webp'), ratio: 1222 / 700 },
    { map: zetoryScreen() as Texture, ratio: 1.6 },
  ]
  const frames: BufferGeometry[] = []
  const boardsAt = screens.map(({ map, ratio }, i) => {
    const w = 13.6
    const h = w / ratio
    const at = basis(stops[i], 10.4, 1.9 + h / 2, -24)
    const q = face(at, basis(stops[i], -3.4, 3.4, 12))
    const screen = new Mesh(new PlaneGeometry(w, h), flat({ map, fog: false }))
    screen.position.copy(at)
    screen.quaternion.copy(q)
    scene.add(screen)
    const place = new Matrix4().compose(at, q, new Vector3(1, 1, 1))
    frames.push(
      new BoxGeometry(w + 0.6, h + 0.6, 0.5).translate(0, 0, -0.3).applyMatrix4(place).toNonIndexed(),
      new BoxGeometry(0.5, 6, 0.4).translate(-w * 0.32, -h / 2 - 2.6, -0.4).applyMatrix4(place).toNonIndexed(),
      new BoxGeometry(0.5, 6, 0.4).translate(w * 0.32, -h / 2 - 2.6, -0.4).applyMatrix4(place).toNonIndexed(),
    )
    return at
  })
  scene.add(new Mesh(mergeGeometries(frames)!, flat({ color: '#26262A', fog: false })))

  // Soft contact shadow that travels with the car.
  const shadow = new Mesh(new PlaneGeometry(6.6, 2.9), flat({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
    map: canvasTexture(256, 128, c => {
      // Safari has no canvas blur, so this is the shadow of a box drawn out of sight.
      c.shadowColor = 'rgba(0,0,0,0.86)'
      c.shadowBlur = 28
      c.shadowOffsetX = 400
      c.fillRect(30 - 400, 26, 196, 76)
    }),
  }))
  shadow.geometry.rotateX(-Math.PI / 2)
  scene.add(shadow)

  // Tyre smoke and streaks of light for speed.
  const streakCount = coarse ? 50 : 110
  const streaks = new InstancedMesh(new BoxGeometry(1, 0.03, 0.03), new MeshBasicMaterial({ color: PAPER, transparent: true, opacity: 0.5, toneMapped: false }), streakCount)
  streaks.instanceMatrix.setUsage(DynamicDrawUsage)
  streaks.frustumCulled = false
  scene.add(streaks)
  const lanes = Array.from({ length: streakCount }, () => ({ x: Math.random() * 60 - 30, y: 0.4 + Math.random() * 5, z: (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 9) }))
  const streakAt = new Matrix4()
  const local = new Matrix4()
  function rush(car: Matrix4, speed: number, dt: number) {
    const amount = Math.min(1, Math.max(0, (speed - 25) / 45))
    streaks.visible = amount > 0.01
    if (!streaks.visible) return
    ;(streaks.material as MeshBasicMaterial).opacity = amount * 0.42
    lanes.forEach((lane, i) => {
      lane.x -= speed * dt * 0.9
      if (lane.x < -30) lane.x += 60
      local.makeScale(1 + amount * 5, 1, 1).setPosition(lane.x, lane.y, lane.z)
      streaks.setMatrixAt(i, streakAt.multiplyMatrices(car, local))
    })
    streaks.instanceMatrix.needsUpdate = true
  }

  /** 0 from the car, 1 from the air. */
  function light(k: number) {
    fog.density = 0.0085 * (1 - k) ** 3
    for (const { material, dim, full } of lit) material.color.lerpColors(dim, full, Math.max(0, k * 1.6 - 0.6))
    streaks.visible = streaks.visible && k < 0.1
    stands.visible = k < 0.55
    shadow.visible = k < 0.2
  }

  /** How many of the start lights are on. */
  function startLights(on: number) {
    lamps.forEach((lamp, i) => lamp.material.color.set(i < on ? ORANGE : '#3A3A3F'))
  }

  return { scene, shadow, rush, light, startLights, boardsAt }
}
