import {
  BufferAttribute, BufferGeometry, DirectionalLight, DoubleSide, HalfFloatType, LinearFilter, Matrix4, Mesh,
  MeshBasicMaterial, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Points, Quaternion, Euler,
  Scene, ShaderMaterial, Texture, Vector2, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer,
} from 'three'
import { GRAFT } from '../brand'
import { buildBoard } from './board'
import { buildCar } from './car'
import { buildCircuit } from './circuit'
import { createRace } from './race'
import { garageLight } from './studio-light'
import {
  flagFragment, flagVertex, flockFragment, pointsFragment, pointsVertex, portraitFragment, portraitVertex, shadeFragment, trailFragment, trailVertex, wallFragment,
} from './shaders'
import { hand, view } from './view'

const smooth = (from: number, to: number, x: number) => { const t = Math.max(0, Math.min(1, (x - from) / (to - from))); return t * t * (3 - 2 * t) }

const DISTANCE = 1 / Math.tan((15 * Math.PI) / 180)

function rasterise(size: [number, number], scale: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = size[0] * scale
  canvas.height = size[1] * scale
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.scale(scale, scale)
  paint(ctx)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

/** Points spread over a flat unit square. */
function scatter(count: number) {
  const out = new Float32Array(count * 3)
  for (let n = 0; n < count; n++) out.set([Math.random() - 0.5, 0, Math.random() - 0.5], n * 3)
  return out
}

/** Points on the faces and side walls of an extruded flat shape. */
function extrude(size: [number, number], depth: number, paint: (c: CanvasRenderingContext2D) => void) {
  const scale = 3
  const { data, width, height } = rasterise(size, scale, paint)
  const inside = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * 4 + 3] > 128
  const face: number[] = []
  const wall: number[] = []
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!inside(x, y)) continue
      const i = y * width + x
      face.push(i)
      if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) wall.push(i)
    }
  }
  return () => {
    const onWall = Math.random() < 0.38
    const from = onWall ? wall : face
    const i = from[(Math.random() * from.length) | 0]
    const x = ((i % width) + Math.random()) / scale
    const y = (Math.floor(i / width) + Math.random()) / scale
    const z = onWall ? (Math.random() - 0.5) * depth : (Math.random() < 0.7 ? 0.5 : -0.5) * depth
    return {
      position: [(x - size[0] / 2) / 100, (size[1] / 2 - y) / 100, z / 100] as const,
      accent: data[i * 4] > 128 ? 1 : 0,
      wall: onWall || z < 0 ? 1 : 0,
    }
  }
}

/**
 * Cuts the photo into interlocking chevrons with the proportions of the K in the logo.
 * Neighbours share vertices, so the mosaic is seamless until a piece moves.
 */
function chevronMosaic(covered: (u: number, v: number) => boolean, rows: number) {
  const h = 1 / rows
  const arm = h * 0.34
  const point = h * 0.3
  const data = { position: [] as number[], uv: [] as number[], aCenter: [] as number[], aSeed: [] as number[], aSide: [] as number[] }
  for (let row = 0; row < rows; row++) {
    const top = 0.5 - row * h
    for (let x = -0.75 - point; x < 0.75; x += arm) {
      const outline = [
        [x, top - h / 2], [x + point, top - h], [x + point + arm, top - h],
        [x + arm, top - h / 2], [x + point + arm, top], [x + point, top],
      ]
      if (!outline.some(([px, py]) => covered(px / 1.5 + 0.5, py + 0.5))) continue
      const cx = x + (point + arm) / 2
      const cy = top - h / 2
      const center = [cx, cy, 0]
      const seed = [Math.random(), Math.random()]
      const push = (corner: number[], side: number) => {
        data.position.push(corner[0], corner[1], 0)
        data.uv.push(corner[0] / 1.5 + 0.5, corner[1] + 0.5)
        data.aCenter.push(...center)
        data.aSeed.push(...seed)
        data.aSide.push(side)
      }
      for (const k of [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]) push(outline[k], 0)
      for (let k = 0; k < 6; k++) {
        const a = outline[k]
        const b = outline[(k + 1) % 6]
        push(a, 0.001); push(b, 0.001); push(b, 1)
        push(a, 0.001); push(b, 1); push(a, 1)
      }
    }
  }
  const geometry = new BufferGeometry()
  const sizes = { position: 3, uv: 2, aCenter: 3, aSeed: 2, aSide: 1 }
  for (const [name, size] of Object.entries(sizes)) {
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(data[name as keyof typeof data]), size))
  }
  return geometry
}

const breathe = () => new Promise<void>(done => setTimeout(done, 16))

/** Builds everything up front, reporting each finished job so the loader's lights are honest. */
export async function createStage(canvas: HTMLCanvasElement, photo: HTMLImageElement, done: (job: 'car' | 'circuit') => void) {
  const coarse = matchMedia('(pointer: coarse)').matches
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, stencil: false, powerPreference: 'high-performance' })
  renderer.setClearColor(0, 0)
  const scene = new Scene()
  const camera = new PerspectiveCamera(30, 1, 0.05, 30)
  camera.position.z = DISTANCE

  const photoTexture = new Texture(photo)
  photoTexture.premultiplyAlpha = true
  photoTexture.minFilter = LinearFilter
  photoTexture.generateMipmaps = false
  photoTexture.needsUpdate = true

  const options = { type: HalfFloatType, depthBuffer: false }
  let trailA = new WebGLRenderTarget(320, 200, options)
  let trailB = new WebGLRenderTarget(320, 200, options)
  const trailMaterial = new ShaderMaterial({
    vertexShader: trailVertex,
    fragmentShader: trailFragment,
    uniforms: {
      uPrev: { value: null }, uFrom: { value: new Vector2(-1, -1) }, uTo: { value: new Vector2(-1, -1) },
      uAspect: { value: 1 }, uRadius: { value: 0.1 }, uDecay: { value: 0.975 }, uTime: { value: 0 },
    },
  })
  const trailScene = new Scene()
  const quad = new Mesh(new PlaneGeometry(2, 2), trailMaterial)
  quad.frustumCulled = false
  trailScene.add(quad)
  const trailCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)

  const flockMaterial = new ShaderMaterial({
    vertexShader: trailVertex,
    fragmentShader: flockFragment,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uTrail: { value: null }, uPointer: { value: new Vector2() }, uQuiet: { value: new Vector4(2, 2, 2, 2) }, uQuiet2: { value: new Vector4(2, 2, 2, 2) },
      uInk: { value: new Vector3(1, 0.302, 0.18) }, uSpark: { value: new Vector3(0.961, 0.961, 0.941) }, uAspect: { value: 1 },
      uRows: { value: 11 }, uPixel: { value: 0.001 }, uAmount: { value: 0 }, uFrom: { value: -1 },
      uRest: { value: 0.74 }, uRipple: { value: 99 }, uSent: { value: 0 },
    },
  })
  const flock = new Mesh(quad.geometry, flockMaterial)
  flock.frustumCulled = false
  const flockScene = new Scene()
  flockScene.add(flock)
  renderer.autoClear = false

  const sample = rasterise([384, 256], 1, c => c.drawImage(photo, 0, 0, 384, 256))
  const covered = (u: number, v: number) => {
    const x = Math.min(383, Math.max(0, Math.round(u * 384)))
    const y = Math.min(255, Math.max(0, Math.round((1 - v) * 256)))
    return sample.data[(y * 384 + x) * 4 + 3] > 0
  }
  const mosaic = chevronMosaic(covered, coarse ? 20 : 24)
  const portraitMaterial = new ShaderMaterial({
    vertexShader: portraitVertex,
    fragmentShader: portraitFragment,
    transparent: true,
    premultipliedAlpha: true,
    side: DoubleSide,
    uniforms: {
      uPhoto: { value: photoTexture }, uBuild: { value: 0 }, uLoose: { value: 0 }, uGone: { value: 0 },
      uEdge: { value: new Vector3(0.039, 0.039, 0.043) },
    },
  })
  const portrait = new Mesh(mosaic, portraitMaterial)
  portrait.matrixAutoUpdate = false
  portrait.frustumCulled = false
  scene.add(portrait)

  const count = coarse ? 26000 : 70000
  const opaque: number[] = []
  for (let i = 0; i < 384 * 256; i++) if (sample.data[i * 4 + 3] > 140) opaque.push(i)
  const car = buildCar()
  done('car')
  await breathe()
  const pickGraft = extrude([112, 112], 24, c => {
    c.fillStyle = '#000'
    c.fill(new Path2D(GRAFT))
    c.fillStyle = '#fff'
    c.beginPath()
    c.arc(16, 16, 16, 0, Math.PI * 2)
    c.fill()
  })
  const buffers = {
    position: new Float32Array(count * 3), aKey: scatter(count), aGraft: new Float32Array(count * 3),
    aColor: new Float32Array(count * 3), aUv: new Float32Array(count * 2), aTraits: new Float32Array(count * 4),
  }
  for (let i = 0; i < count; i++) {
    const pixel = opaque[(Math.random() * opaque.length) | 0]
    const u = ((pixel % 384) + Math.random()) / 384
    const v = 1 - (Math.floor(pixel / 384) + Math.random()) / 256
    const graft = pickGraft()
    buffers.position.set([(u - 0.5) * 1.5, v - 0.5, 0], i * 3)
    buffers.aGraft.set(graft.position, i * 3)
    buffers.aColor.set([0, 1, 2].map(k => sample.data[pixel * 4 + k] / 255), i * 3)
    buffers.aUv.set([u, v], i * 2)
    buffers.aTraits.set([Math.random(), 0, graft.accent, graft.wall], i * 4)
  }
  const cloud = new BufferGeometry()
  for (const [name, array] of Object.entries(buffers)) {
    cloud.setAttribute(name, new BufferAttribute(array, array.length / count))
  }
  const matrices = { portraitIn: new Matrix4(), car: new Matrix4(), key: new Matrix4(), graft: new Matrix4() }
  const pointsMaterial = new ShaderMaterial({
    vertexShader: pointsVertex,
    fragmentShader: pointsFragment,
    uniforms: {
      uPortraitIn: { value: matrices.portraitIn }, uKey: { value: matrices.key },
      uGraft: { value: matrices.graft },
      uShape: { value: 0 }, uBurst: { value: 0 }, uDock: { value: 1 }, uTime: { value: 0 }, uPixel: { value: 3 },
      uPointer: { value: new Vector2() }, uReach: { value: 0 }, uAspect: { value: 1 },
    },
  })
  const points = new Points(cloud, pointsMaterial)
  points.frustumCulled = false
  scene.add(points)

  const light = garageLight(renderer)
  const sun = () => { const l = new DirectionalLight(0xffffff, 0.75); l.position.set(3, 6, 4); return l }
  scene.environment = light.texture
  scene.add(car.root, sun())
  await breathe()
  const circuit = buildCircuit(coarse)
  circuit.scene.environment = light.texture
  circuit.scene.add(sun())
  const race = createRace(car, circuit)
  await breathe()
  const board = buildBoard(coarse)
  board.scene.environment = light.texture
  board.scene.add(sun())
  await breathe()

  const flag = new Mesh(new PlaneGeometry(1, 1, 90, 24), new ShaderMaterial({
    vertexShader: flagVertex, fragmentShader: flagFragment, side: DoubleSide,
    uniforms: { uTime: { value: 0 }, uCells: { value: new Vector2(16, 9) } },
  }))
  flag.frustumCulled = false
  flag.visible = false
  scene.add(flag)

  // Fades the circuit up from black.
  const veilScene = new Scene()
  const veil = new Mesh(quad.geometry, new MeshBasicMaterial({ color: 0x0a0a0b, transparent: true, depthTest: false }))
  veil.frustumCulled = false
  veilScene.add(veil)

  // Darkens the board under the words: from the left on a wide screen, from the bottom on a phone.
  const shade = new Mesh(quad.geometry, new ShaderMaterial({
    vertexShader: trailVertex, fragmentShader: shadeFragment, transparent: true, depthTest: false, depthWrite: false,
    uniforms: { uAmount: { value: 0 }, uWide: { value: 1 }, uLine: { value: 0.54 } },
  }))
  shade.frustumCulled = false
  const shadeScene = new Scene()
  shadeScene.add(shade)

  const wall = new Mesh(quad.geometry, new ShaderMaterial({
    vertexShader: trailVertex, fragmentShader: wallFragment, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false,
    uniforms: {
      uAspect: { value: 1 }, uRows: { value: 9 }, uPixel: { value: 0.001 }, uTime: { value: 0 }, uBox: { value: new Vector4() }, uTip: { value: new Vector2() },
      uLevel: { value: 0 }, uBand: { value: 0 }, uWords: { value: 0 }, uKeep: { value: 0 }, uOutline: { value: 0 }, uLoose: { value: 0 },
    },
  }))
  wall.frustumCulled = false
  const wallScene = new Scene()
  wallScene.add(wall)
  let arrived = 0
  /** Where the introduction's words end on a wide screen, in the scene's own units. */
  let wordsEnd = 0
  let word = -1

  const quiet = new Vector4(2, 2, 2, 2)
  const quiet2 = new Vector4(2, 2, 2, 2)
  const nowhere = new Vector4(2, 2, 2, 2)
  const aim = new Vector2(0.5, 0.5)
  const place2 = new Vector2()
  let formEdge = 0.56
  let aspect = 1
  let portraitHeight = 1.9
  /** Narrow screens raise the portrait so the name crosses the neck, not the mouth. */
  let portraitLift = 0
  /** The innestolabs mark on narrow screens: between the menu and the first line of words. */
  let markAt = 0.46
  let markSize = 0.5
  let cssHeight = 1
  /** Fits the portrait and the sheets to the space the words really leave, which on a phone depends on the browser's own bars. */
  function seat() {
    const stage = document.querySelector<HTMLElement>('.hero-stage')
    const above = document.querySelector('.hero-back')?.getBoundingClientRect()
    const below = document.querySelector('.hero-front')?.getBoundingClientRect()
    const wide = aspect > 0.95
    portraitHeight = 2.08
    portraitLift = 0
    if (!wide && stage && above && below) {
      // Hair just over the first name, chin clear of the surname.
      const chin = 1 - (2 * (below.top - stage.getBoundingClientRect().top)) / cssHeight
      const hair = 1 - (2 * (parseFloat(getComputedStyle(document.querySelector('.hero-back')!).top) + above.height * 0.6)) / cssHeight
      portraitHeight = Math.min(2.08, 3.6 * aspect, ((hair - chin) * 0.95) / 0.5)
      const foot = Math.min(-0.72 + 0.12, hair - portraitHeight * 0.8)
      portraitLift = foot + 1.03
      // The dark at the bottom has to be solid by the time the portrait ends.
      stage.style.setProperty('--fade', `${Math.round((1 + foot) * cssHeight)}px`)
    }
    const copy = document.querySelector<HTMLElement>('.studio-copy')
    if (copy && !wide) {
      const top = 1 - (2 * 84) / cssHeight
      const bottom = 1 - (2 * (copy.offsetTop - 22)) / cssHeight
      markSize = Math.max(0.2, Math.min(aspect * 1.1, (top - bottom) / 1.24))
      markAt = (top + bottom) / 2
    }
    const about = document.querySelector<HTMLElement>('.about')
    const steps = document.querySelector<HTMLElement>('.steps')
    const all = document.querySelector<HTMLElement>('.step-all')
    if (about) wordsEnd = ((about.offsetLeft + about.offsetWidth) / (canvas.clientWidth || 1) * 2 - 1) * aspect
    if (about && steps && all && !wide) board.frame(about.offsetTop / cssHeight, (steps.offsetTop + steps.offsetHeight - all.offsetHeight) / cssHeight)
  }
  function resize() {
    const width = canvas.clientWidth
    cssHeight = canvas.clientHeight
    aspect = width / cssHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 1.75))
    renderer.setSize(width, cssHeight, false)
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    seat()
    trailMaterial.uniforms.uAspect.value = aspect
    flockMaterial.uniforms.uAspect.value = aspect
    formEdge = (document.querySelector('.contact-main')?.getBoundingClientRect().right ?? width * 0.56) / width + 0.005
    flockMaterial.uniforms.uPixel.value = 0.7 / (cssHeight * renderer.getPixelRatio())
    // Keep the flock out from under the words either side of the portrait.
    const top = document.querySelector('.hero-stage')?.getBoundingClientRect().top ?? 0
    for (const [selector, box] of [['.hero-left p', quiet], ['.hero-right', quiet2]] as const) {
      const text = document.querySelector(selector)?.getBoundingClientRect()
      if (text) {
        box.set(
          text.left / width - 0.01, 1 - (text.bottom - top) / cssHeight - 0.01,
          text.right / width, 1 - (text.top - top) / cssHeight + 0.01)
      }
    }
    pointsMaterial.uniforms.uPixel.value =
      renderer.getPixelRatio() * cssHeight * (coarse ? 0.0058 : 0.0036) * Math.min(1, portraitHeight / 1.5)
  }

  const pointer = { x: 0.62, y: 0.6, seen: -1e9, mouse: false }
  const soft = { x: 0, y: 0 }
  const last = new Vector2(0.62, 0.6)
  const onMove = (e: PointerEvent) => {
    pointer.x = e.clientX / innerWidth
    pointer.y = 1 - e.clientY / innerHeight
    pointer.seen = performance.now()
    pointer.mouse = e.pointerType !== 'touch'
  }
  const onLeave = () => { pointer.mouse = false }

  const place = new Vector3()
  const size = new Vector3()
  const turn = new Quaternion()
  const euler = new Euler()
  const flatten = new Matrix4()

  const compose = (m: Matrix4, x: number, y: number, z: number, scale: number, rx: number, ry: number) =>
    m.compose(place.set(x, y, z), turn.setFromEuler(euler.set(rx, ry, 0)), size.setScalar(scale))

  let frame = 0
  let cleared = false
  let before = 0
  let spin = 0
  /** Where the portrait comes to rest beside the introduction: above the words on a phone, to their right otherwise. */
  function beside() {
    if (aspect > 0.95) return { x: aspect * 0.55, tall: Math.min(1.92, aspect * 1.12), foot: -1.03 }
    const foot = 0.88 - 2 * board.words()
    const hair = 1 - (2 * 88) / cssHeight
    return { x: aspect * 0.1, tall: Math.min((hair - foot) / 0.8, aspect * 2.3), foot }
  }

  /** The orange between the hero and the introduction: the whole wall, then a panel behind the portrait, then the key. */
  function hang(now: number, dt: number) {
    const u = wall.material.uniforms
    const wide = aspect > 0.95
    const { foot } = beside()
    const fold = smooth(0.4, 0.82, view.near)
    const mix = (a: number, b: number, k = fold) => a + (b - a) * k
    // The portrait is lit in orange, so all of it has orange behind it. The point sits low, beside the buttons.
    const rest = wide
      ? { left: Math.max(wordsEnd + 0.16, aspect * -0.06), tip: -0.5, slope: 0.66 }
      : { left: -aspect * 1.5, tip: foot + 0.34, slope: 0.66 }
    const top = 1 - (2 * 88) / cssHeight
    const { x, y, size: s } = board.spot
    u.uBox.value.set(mix(rest.left, x - s / 2), mix(-2.4, y - s * 0.4), mix(aspect + 1.2, x + s / 2), mix(top, y + s * 0.4))
    u.uTip.value.set(mix(rest.tip, y), mix(rest.slope, 0))
    // How far the wall has to reach past the panel to fill every corner of the screen.
    const reach = Math.max(1 - top, ...[-1, 1].map(sy => (rest.left + rest.slope * Math.abs(sy - rest.tip) + aspect) / 1.2))
    const open = 1 - smooth(0, 1, view.pull)
    const fringe = wide ? 0.42 : 0.3
    const gone = smooth(0.74, 0.92, view.near)
    u.uLevel.value = mix(fringe, reach + 1.45, open) * (1 - gone) - gone * s
    u.uBand.value = mix(fringe, 1.1, Math.min(1, open * 3)) * (1 - gone * 0.6)
    u.uTime.value = now / 1000
    u.uAspect.value = aspect
    u.uRows.value = wide ? 9 : 11
    u.uPixel.value = 1 / (cssHeight * renderer.getPixelRatio())
    u.uWords.value = wide ? (wordsEnd / aspect) * 0.5 + 0.51 : -1
    u.uKeep.value = smooth(0.6, 0.92, view.pull) * (1 - smooth(0.1, 0.35, view.near))

    // Left alone it goes through the three words by itself.
    const settled = view.pull > 0.97 && view.near < 0.02
    if (!settled) arrived = now
    const t = ((now - arrived) / 1000) % 11
    const shown = !settled ? -1 : t < 2.2 ? -1 : t < 4.2 ? 0 : t < 6.2 ? 1 : t < 8.2 ? 2 : -1
    if (shown !== word) dispatchEvent(new CustomEvent('sheet', { detail: word = shown }))
    const ease = Math.min(1, dt * 7)
    u.uOutline.value += ((shown === 0 ? 1 : 0) - u.uOutline.value) * ease
    u.uLoose.value += ((shown === 1 ? 1 : 0) - u.uLoose.value) * ease
    renderer.render(wallScene, trailCamera)
  }

  function render(now: number) {
    frame = requestAnimationFrame(render)
    const dt = Math.min(0.05, (now - before) / 1000)
    before = now
    if (view.covered && !view.driving) {
      if (!cleared) renderer.clear()
      cleared = true
      return
    }
    cleared = false
    if (view.driving || (view.race > 0 && !view.past)) {
      if (car.root.parent !== circuit.scene) circuit.scene.add(car.root)
      car.root.visible = true
      race.update(now, dt, aspect)
      renderer.clear()
      renderer.render(circuit.scene, race.camera)
      veil.material.opacity = view.driving ? 0 : 1 - view.race
      if (veil.material.opacity > 0) renderer.render(veilScene, trailCamera)
      return
    }
    const onBoard = view.pull > 0 && view.board > 0
    // The portrait and the orange behind it stay until the orange has folded up into the key.
    const standing = view.near < 0.95 && view.part < 0.01
    const landed = view.toKey >= 1 && !standing
    if (onBoard) {
      if (landed) {
        soft.x += ((pointer.x - 0.5) * 2 - soft.x) * 0.06
        soft.y += ((pointer.y - 0.5) * 2 - soft.y) * 0.06
      }
      board.update(now / 1000, dt, canvas.clientWidth, cssHeight, soft)
      renderer.clear()
      // The board is not behind the introduction. It comes up out of the black as the orange folds into the key.
      const lit = view.part > 0 ? 1 : smooth(0.36, 0.85, view.near)
      if (lit > 0) renderer.render(board.scene, board.camera)
      veil.material.opacity = 1 - lit
      if (lit < 1) renderer.render(veilScene, trailCamera)
      shade.material.uniforms.uAmount.value = lit
      shade.material.uniforms.uWide.value = aspect > 0.95 ? 1 : 0
      shade.material.uniforms.uLine.value = 1.03 - board.words()
      if (standing) hang(now, dt)
      if (landed || aspect > 0.95) renderer.render(shadeScene, trailCamera)
      veil.material.opacity = 1 - view.board
      if (veil.material.opacity > 0) renderer.render(veilScene, trailCamera)
      if (landed) return
    } else board.tidy()
    if (car.root.parent !== scene) scene.add(car.root)
    const time = now / 1000
    const shape = view.toKey + view.toGraft
    const burst = view.burst
    const contact = view.toContact
    const wide = aspect > 0.95

    // A mouse resting on the portrait keeps its place; only an absent one is left to wander.
    const idle = now - pointer.seen > 2600 && !(pointer.mouse && contact < 0.5)
    if (idle) {
      // Left alone, the flock circles behind the portrait.
      const cx = contact > 0.5 && wide ? 0.75 : 0.5
      pointer.x += (cx + Math.cos(time * 0.5) * (wide ? 0.24 : contact > 0.5 ? 0.42 : 0.2) - pointer.x) * 0.045
      pointer.y += (0.56 + Math.sin(time * 0.5) * 0.24 - pointer.y) * 0.045
    }
    soft.x += ((pointer.x - 0.5) * 2 - soft.x) * 0.06
    soft.y += ((pointer.y - 0.5) * 2 - soft.y) * 0.06

    const t = trailMaterial.uniforms
    const speed = Math.hypot((pointer.x - last.x) * aspect, pointer.y - last.y)
    t.uFrom.value.copy(last)
    t.uTo.value.lerpVectors(last, place.set(pointer.x, pointer.y, 0) as unknown as Vector2, 0.35)
    last.copy(t.uTo.value)
    t.uRadius.value = (wide ? 0.3 : 0.2) + Math.min(speed * 0.5, 0.1)
    t.uTime.value = time
    t.uPrev.value = trailA.texture
    renderer.setRenderTarget(trailB)
    renderer.render(trailScene, trailCamera)
    renderer.setRenderTarget(null)
    ;[trailA, trailB] = [trailB, trailA]

    const tilt = soft.x * 0.22
    const nod = -soft.y * 0.08
    const h = portraitHeight * (1 + view.push * 0.16)
    // The photo itself never turns or bends with the pointer: that warps the face.
    // From the middle of the hero to the side of the introduction, whole and upright the entire way.
    const to = onBoard ? smooth(0, 1, view.pull) : 0
    const seated = beside()
    // It leaves before the orange behind it folds up: downwards, or to the side on a phone, where the dark would cut the face.
    const sink = smooth(0, 0.7, view.near)
    const tall = h + (seated.tall - h) * to
    const foot = (-1.03 + portraitLift) * (1 - to) + (seated.foot - (aspect > 0.95 ? sink * seated.tall : 0)) * to
    const middle = (seated.x + (aspect > 0.95 ? 0 : sink * (aspect + seated.tall * 0.6))) * to
    compose(matrices.portraitIn, middle - 0.012 * tall, foot + tall / 2, 0, tall, 0, 0)
    const launching = view.launch > 0 && view.launch < 1
    if (launching) {
      const scale = Math.min(0.46, aspect * 0.3)
      const reach = aspect + 3.4 * scale
      compose(matrices.car, -reach + view.launch * reach * 2, -0.5, 0, scale, 0.06, 0)
      spin += dt * 60
    }
    car.root.visible = launching
    if (launching) {
      car.spinners.forEach(w => { w.rotation.z = -spin })
      car.steerers.forEach(w => { w.rotation.y = 0 })
      car.flap(0.8, time)
      car.root.matrixAutoUpdate = false
      car.root.matrix.copy(matrices.car)
      car.root.matrixWorldNeedsUpdate = true
    }
    // On the way to the studio the points come in from off to the right instead.
    compose(matrices.key, aspect + 1.6, 0, 0, 2.2, 0, 0)
    matrices.key.premultiply(flatten.makeScale(1 / aspect, 1, 1))
    compose(
      matrices.graft, wide ? -aspect * 0.5 : 0, wide ? 0 : markAt, 0,
      wide ? Math.min(1.05, aspect * 0.62) : markSize,
      nod - 0.06, tilt * 1.6 + 0.8 - view.graftTurn * 1.1,
    )

    portrait.matrix.copy(matrices.portraitIn)
    portrait.visible = burst < 0.02 && view.toGraft === 0 && !landed && view.near < 0.75
    const u = portraitMaterial.uniforms
    u.uBuild.value = view.build

    const p = pointsMaterial.uniforms
    p.uShape.value = shape
    p.uBurst.value = burst
    p.uDock.value = view.dock
    p.uTime.value = time
    p.uPointer.value.set(last.x * 2 - 1, last.y * 2 - 1)
    p.uAspect.value = aspect
    p.uReach.value += ((idle || coarse ? 0 : 1) - p.uReach.value) * 0.05
    points.visible = burst < 0.99 && view.toGraft > 0

    flag.visible = view.flag > 0 && view.flag < 1
    if (flag.visible) {
      const w = aspect * 2.9
      flag.scale.set(w, 2.9, 1)
      flag.position.set((1 - view.flag * 2) * (aspect + w / 2 + 0.3), 0, 0.35)
      flag.material.uniforms.uTime.value = time
      flag.material.uniforms.uCells.value.set(Math.round(w / 0.3), 9)
    }

    const k = flockMaterial.uniforms
    const talking = contact > 0
    k.uAmount.value = talking ? contact : Math.max(0, 1 - view.toKey * 5) * Math.min(1, view.build)
    k.uTrail.value = trailA.texture
    k.uRest.value = talking ? 0.74 : 0
    k.uRows.value = talking ? 11 : wide ? 20 : 25
    k.uFrom.value = talking ? formEdge : -1
    k.uQuiet.value.copy(talking ? nowhere : quiet)
    k.uQuiet2.value.copy(talking ? nowhere : quiet2)
    if (talking) {
      k.uInk.value.set(1, 0.302, 0.18)
      const field = document.activeElement?.closest('.contact form label')?.getBoundingClientRect()
      if (field) aim.lerp(place2.set((field.left + field.width * 0.6) / innerWidth, 1 - (field.top + field.height * 0.65) / innerHeight), 0.09)
      else aim.lerp(last, 0.12)
      k.uPointer.value.copy(aim)
      k.uRipple.value = (now - view.typedAt) / 1000
      k.uSent.value += ((view.sent ? 1 : 0) - k.uSent.value) * 0.035
    } else {
      k.uInk.value.set(0.039, 0.039, 0.043)
      k.uPointer.value.copy(last)
      k.uSent.value = 0
    }

    if (!onBoard) renderer.clear()
    renderer.clearDepth()
    if (k.uAmount.value > 0) renderer.render(flockScene, trailCamera)
    renderer.render(scene, camera)
    // On a phone the dark comes up with the portrait and hides where the photo ends, so it goes on top.
    if (onBoard && !wide) {
      shade.material.uniforms.uAmount.value = 1.087
      shade.material.uniforms.uLine.value += ((foot + 1) / 2 + 0.12 - shade.material.uniforms.uLine.value) * (1 - sink)
      renderer.render(shadeScene, trailCamera)
    }
  }

  resize()
  // Compile both worlds now, behind the loader, so no scroll has to wait for it.
  car.root.visible = true
  flag.visible = true
  circuit.scene.add(car.root)
  race.update(0, 0.016, aspect)
  renderer.render(circuit.scene, race.camera)
  board.update(0, 0.016, canvas.clientWidth, cssHeight, soft)
  renderer.render(board.scene, board.camera)
  renderer.render(wallScene, trailCamera)
  scene.add(car.root)
  renderer.render(scene, camera)
  renderer.render(flockScene, trailCamera)
  renderer.clear()
  flag.visible = false
  done('circuit')
  await breathe()

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  addEventListener('pointermove', onMove, { passive: true })
  addEventListener('pointerdown', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  frame = requestAnimationFrame(render)

  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    removeEventListener('pointermove', onMove)
    removeEventListener('pointerdown', onMove)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    scene.traverse(o => {
      if (o instanceof Mesh || o instanceof Points) o.geometry.dispose()
    })
    for (const world of [circuit.scene, board.scene]) {
      world.traverse(o => {
        if (o instanceof Mesh || o instanceof Points) o.geometry.dispose()
      })
    }
    light.dispose()
    trailA.dispose()
    trailB.dispose()
    renderer.dispose()
  }
}
