import {
  BufferAttribute, BufferGeometry, DoubleSide, HalfFloatType, LinearFilter, Matrix4, Mesh,
  OrthographicCamera, PerspectiveCamera, PlaneGeometry, Points, Quaternion, Euler,
  Scene, ShaderMaterial, Texture, Vector2, Vector3, Vector4, WebGLRenderTarget, WebGLRenderer,
} from 'three'
import { CHEVRON, GRAFT, N } from '../brand'
import {
  flockFragment, pointsFragment, pointsVertex, portraitFragment, portraitVertex, trailFragment, trailVertex,
} from './shaders'
import { view } from './view'

const DISTANCE = 1 / Math.tan((15 * Math.PI) / 180)

/** Hand-placed relief for this one photo: skull, nose, chest. Returns local z. */
function relief(u: number, v: number) {
  const head = Math.max(0, 1 - ((u - 0.512) / 0.15) ** 2 - ((v - 0.63) / 0.27) ** 2)
  const nose = Math.exp(-(((u - 0.495) / 0.018) ** 2 + ((v - 0.585) / 0.045) ** 2))
  const chest = Math.exp(-(((u - 0.56) / 0.24) ** 2 + ((v - 0.08) / 0.26) ** 2))
  return head ** 0.75 * 0.13 + nose * 0.022 + chest * 0.07
}

function rasterise(size: [number, number], scale: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = size[0] * scale
  canvas.height = size[1] * scale
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.scale(scale, scale)
  paint(ctx)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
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
      const z = ([px, py]: number[]) => relief(px / 1.5 + 0.5, py + 0.5)
      const cx = x + (point + arm) / 2
      const cy = top - h / 2
      const center = [cx, cy, relief(cx / 1.5 + 0.5, cy + 0.5)]
      const seed = [Math.random(), Math.random()]
      const push = (corner: number[], side: number) => {
        data.position.push(corner[0], corner[1], z(corner))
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

export function createStage(canvas: HTMLCanvasElement, photo: HTMLImageElement) {
  const coarse = matchMedia('(pointer: coarse)').matches
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' })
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
      uTrail: { value: null }, uPointer: { value: new Vector2() }, uQuiet: { value: new Vector4(2, 2, 2, 2) },
      uInk: { value: new Vector3() }, uSpark: { value: new Vector3(0.961, 0.961, 0.941) }, uAspect: { value: 1 },
      uRows: { value: 26 }, uPixel: { value: 0.001 }, uAmount: { value: 0 }, uFrom: { value: -1 },
      uRest: { value: 0 }, uRipple: { value: 99 }, uSent: { value: 0 },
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
  const pickNk = extrude([146, 100], 26, c => {
    c.fillStyle = '#000'
    c.fill(new Path2D(N))
    c.fillStyle = '#fff'
    c.fill(new Path2D(CHEVRON))
  })
  const pickGraft = extrude([112, 112], 24, c => {
    c.fillStyle = '#000'
    c.fill(new Path2D(GRAFT))
    c.fillStyle = '#fff'
    c.beginPath()
    c.arc(16, 16, 16, 0, Math.PI * 2)
    c.fill()
  })
  const buffers = {
    position: new Float32Array(count * 3), aNk: new Float32Array(count * 3), aGraft: new Float32Array(count * 3),
    aColor: new Float32Array(count * 3), aUv: new Float32Array(count * 2), aTraits: new Float32Array(count * 4),
  }
  for (let i = 0; i < count; i++) {
    const pixel = opaque[(Math.random() * opaque.length) | 0]
    const u = ((pixel % 384) + Math.random()) / 384
    const v = 1 - (Math.floor(pixel / 384) + Math.random()) / 256
    const nk = pickNk()
    const graft = pickGraft()
    buffers.position.set([(u - 0.5) * 1.5, v - 0.5, relief(u, v)], i * 3)
    buffers.aNk.set(nk.position, i * 3)
    buffers.aGraft.set(graft.position, i * 3)
    buffers.aColor.set([0, 1, 2].map(k => sample.data[pixel * 4 + k] / 255), i * 3)
    buffers.aUv.set([u, v], i * 2)
    buffers.aTraits.set([Math.random(), nk.accent, graft.accent, nk.wall + graft.wall * 2], i * 4)
  }
  const cloud = new BufferGeometry()
  for (const [name, array] of Object.entries(buffers)) {
    cloud.setAttribute(name, new BufferAttribute(array, array.length / count))
  }
  const matrices = { portraitIn: new Matrix4(), nk: new Matrix4(), graft: new Matrix4() }
  const pointsMaterial = new ShaderMaterial({
    vertexShader: pointsVertex,
    fragmentShader: pointsFragment,
    uniforms: {
      uPortraitIn: { value: matrices.portraitIn }, uNk: { value: matrices.nk },
      uGraft: { value: matrices.graft },
      uShape: { value: 0 }, uBurst: { value: 0 }, uDock: { value: 1 }, uTime: { value: 0 }, uPixel: { value: 3 },
      uPointer: { value: new Vector2() }, uReach: { value: 0 }, uAspect: { value: 1 },
    },
  })
  const points = new Points(cloud, pointsMaterial)
  points.frustumCulled = false
  scene.add(points)

  const quiet = new Vector4(2, 2, 2, 2)
  const aim = new Vector2(0.5, 0.5)
  const place2 = new Vector2()
  let formEdge = 0.56
  const nowhere = new Vector4(2, 2, 2, 2)
  let aspect = 1
  let portraitHeight = 1.9
  let cssHeight = 1
  function resize() {
    const width = canvas.clientWidth
    cssHeight = canvas.clientHeight
    aspect = width / cssHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio, coarse ? 1.5 : 1.75))
    renderer.setSize(width, cssHeight, false)
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    portraitHeight = Math.min(1.92, 3.41 * aspect)
    trailMaterial.uniforms.uAspect.value = aspect
    flockMaterial.uniforms.uAspect.value = aspect
    formEdge = (document.querySelector('.contact-main')?.getBoundingClientRect().right ?? width * 0.56) / width + 0.005
    flockMaterial.uniforms.uPixel.value = 0.7 / (cssHeight * renderer.getPixelRatio())
    // Keep the flock out from under the intro sentence.
    const text = document.querySelector('.hero-left p')?.getBoundingClientRect()
    const top = document.querySelector('.hero-stage')?.getBoundingClientRect().top ?? 0
    if (text) {
      quiet.set(
        text.left / width - 0.01, 1 - (text.bottom - top) / cssHeight - 0.01,
        text.right / width, 1 - (text.top - top) / cssHeight + 0.01)
    }
    pointsMaterial.uniforms.uPixel.value =
      renderer.getPixelRatio() * cssHeight * (coarse ? 0.0058 : 0.0036) * Math.min(1, portraitHeight / 1.5)
  }

  const pointer = { x: 0.62, y: 0.6, seen: -1e9 }
  const soft = { x: 0, y: 0 }
  const last = new Vector2(0.62, 0.6)
  const onMove = (e: PointerEvent) => {
    pointer.x = e.clientX / innerWidth
    pointer.y = 1 - e.clientY / innerHeight
    pointer.seen = performance.now()
  }

  const place = new Vector3()
  const size = new Vector3()
  const turn = new Quaternion()
  const euler = new Euler()
  const compose = (m: Matrix4, x: number, y: number, z: number, scale: number, rx: number, ry: number) =>
    m.compose(place.set(x, y, z), turn.setFromEuler(euler.set(rx, ry, 0)), size.setScalar(scale))

  let frame = 0
  let cleared = false
  function render(now: number) {
    frame = requestAnimationFrame(render)
    if (!view.active) {
      if (!cleared) renderer.clear()
      cleared = true
      return
    }
    cleared = false
    const time = now / 1000
    const shape = view.toNk + view.toGraft
    const burst = view.burst
    const contact = view.toContact
    const wide = aspect > 0.95

    const idle = now - pointer.seen > 2600
    if (idle) {
      // Left alone, the flock circles behind the portrait.
      const cx = contact > 0.5 && wide ? 0.75 : 0.5
      pointer.x += (cx + Math.cos(time * 0.5) * (wide ? 0.24 : 0.42) - pointer.x) * 0.045
      pointer.y += (0.56 + Math.sin(time * 0.5) * 0.24 - pointer.y) * 0.045
    }
    soft.x += ((pointer.x - 0.5) * 2 - soft.x) * 0.06
    soft.y += ((pointer.y - 0.5) * 2 - soft.y) * 0.06

    const t = trailMaterial.uniforms
    const speed = Math.hypot((pointer.x - last.x) * aspect, pointer.y - last.y)
    t.uFrom.value.copy(last)
    t.uTo.value.lerpVectors(last, place.set(pointer.x, pointer.y, 0) as unknown as Vector2, 0.35)
    last.copy(t.uTo.value)
    t.uRadius.value = (wide ? 0.3 : 0.16) + Math.min(speed * 0.5, 0.1)
    t.uTime.value = time
    t.uPrev.value = trailA.texture
    renderer.setRenderTarget(trailB)
    renderer.render(trailScene, trailCamera)
    renderer.setRenderTarget(null)
    ;[trailA, trailB] = [trailB, trailA]

    const tilt = soft.x * 0.16
    const nod = -soft.y * 0.05
    const h = portraitHeight * (1 + view.push * 0.16)
    compose(matrices.portraitIn, -0.012 * h - soft.x * 0.03, -1.03 + h / 2, 0, h, nod, tilt)
    compose(
      matrices.nk, wide ? aspect * 0.5 : 0, wide ? 0.02 : 0.42, 0,
      wide ? Math.min(0.92, aspect * 0.52) : aspect * 1.0,
      nod + 0.08, tilt * 1.6 - 0.75 + view.nkTurn * 1.35,
    )
    compose(
      matrices.graft, wide ? -aspect * 0.5 : 0, wide ? 0 : 0.46, 0,
      wide ? Math.min(1.05, aspect * 0.62) : aspect * 1.1,
      nod - 0.06, tilt * 1.6 + 0.8 - view.graftTurn * 1.1,
    )

    portrait.matrix.copy(matrices.portraitIn)
    const gone = shape * 2
    portrait.visible = gone < 1 && burst < 0.02
    const u = portraitMaterial.uniforms
    u.uBuild.value = view.build
    u.uLoose.value = Math.min(1, gone * 1.6)
    u.uGone.value = gone

    const p = pointsMaterial.uniforms
    p.uShape.value = shape
    p.uBurst.value = burst
    p.uDock.value = view.dock
    p.uTime.value = time
    p.uPointer.value.set(last.x * 2 - 1, last.y * 2 - 1)
    p.uAspect.value = aspect
    p.uReach.value += ((idle || coarse ? 0 : 1) - p.uReach.value) * 0.05
    points.visible = shape > 0.01 && burst < 0.99

    const k = flockMaterial.uniforms
    const talking = contact > 0
    k.uAmount.value = talking ? contact : Math.max(0, 1 - view.toNk * 5) * Math.min(1, view.build)
    k.uTrail.value = trailA.texture
    k.uRest.value = talking ? 0.74 : 0
    k.uRows.value = talking ? 11 : wide ? 20 : 25
    k.uFrom.value = talking ? formEdge : -1
    k.uQuiet.value.copy(talking ? nowhere : quiet)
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

    renderer.clear()
    if (k.uAmount.value > 0) renderer.render(flockScene, trailCamera)
    renderer.render(scene, camera)
  }

  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  addEventListener('pointermove', onMove, { passive: true })
  frame = requestAnimationFrame(render)

  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    removeEventListener('pointermove', onMove)
    scene.traverse(o => {
      if (o instanceof Mesh || o instanceof Points) o.geometry.dispose()
    })
    trailA.dispose()
    trailB.dispose()
    renderer.dispose()
  }
}
