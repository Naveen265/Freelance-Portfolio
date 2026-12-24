import { useEffect, useRef } from 'react'
import { calm, gsap } from '../motion'

/**
 * 200,000 lines of code becoming 50,000. One tile is 1,000 lines, so the numbers on screen are the real ones:
 * 200 tiles in a tangle, four copies of everything, fold into 50 in order. Tiles can be pushed around.
 */
const KEEP = 50
const COPIES = 4
const ALL = KEEP * COPIES
const COLS = 10

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const ease = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k) }

/** `shrink.done` runs 0 to 1 and is owned by the scroll timeline. */
export default function Refactor({ shrink }: { shrink: { done: number } }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const c = canvas.getContext('2d')!
    const rnd = seeded(77)
    const order = Array.from({ length: ALL }, (_, i) => i).filter(i => i % COPIES).sort(() => rnd() - 0.5)
    const tiles = Array.from({ length: ALL }, (_, i) => ({
      group: Math.floor(i / COPIES), kept: i % COPIES === 0, gone: i % COPIES ? (order.indexOf(i) + 1) / order.length : 2,
      // Two throws of the dice pull the heap towards its middle.
      u: (rnd() + rnd()) / 2, v: (rnd() + rnd()) / 2, turn: (rnd() - 0.5) * 2.1, late: rnd() * 0.3, big: 0.85 + rnd() * 0.35,
      x: 0, y: 0, vx: 0, vy: 0,
    }))
    const wires = Array.from({ length: 70 }, () => [Math.floor(rnd() * ALL), Math.floor(rnd() * ALL), (rnd() - 0.5) * 220] as const)
    const mouse = { x: -1e4, y: -1e4 }
    let w = 0
    let h = 0
    let tw = 0
    let th = 0
    let sprites: HTMLCanvasElement[] = []

    const paint = (group: number) => {
      const s = document.createElement('canvas')
      const k = Math.min(devicePixelRatio, 2) * 1.25
      s.width = tw * k
      s.height = th * k
      const p = s.getContext('2d')!
      p.scale(k, k)
      const hot = group % 7 === 3
      const line = seeded(group * 97 + 13)
      p.fillStyle = hot ? '#FF4D2E' : '#0A0A0B'
      p.beginPath()
      p.roundRect(0, 0, tw, th, tw * 0.09)
      p.fill()
      const pad = tw * 0.14
      const row = (th - pad * 2) / 8
      let indent = 0
      for (let r = 0; r < 8; r++) {
        const from = pad + indent * tw * 0.1
        const first = tw * (0.12 + line() * 0.18)
        const rest = Math.min(tw - pad - from - first - tw * 0.05, tw * line() * 0.5)
        p.fillStyle = hot ? '#0A0A0B' : r === 0 || line() < 0.24 ? '#FF4D2E' : '#F5F5F0'
        p.fillRect(from, pad + r * row, first, row * 0.42)
        p.fillStyle = hot ? '#0A0A0B' : '#8D8D92'
        if (rest > 3) p.fillRect(from + first + tw * 0.05, pad + r * row, rest, row * 0.42)
        indent = Math.max(0, Math.min(3, indent + (r === 6 ? -3 : line() < 0.55 ? 1 : -1)))
      }
      return s
    }

    const resize = () => {
      w = canvas.clientWidth
      h = canvas.clientHeight
      const dpr = Math.min(devicePixelRatio, 2)
      canvas.width = w * dpr
      canvas.height = h * dpr
      c.setTransform(dpr, 0, 0, dpr, 0, 0)
      tw = Math.min((w / COLS) * 0.8, (h / (KEEP / COLS)) * 0.62)
      th = tw * 1.24
      sprites = Array.from({ length: KEEP }, (_, i) => paint(i))
    }

    const spot = (t: (typeof tiles)[number], done: number) => {
      const k = ease((done - 0.12 - t.late) / 0.5)
      const gx = w / 2 + ((t.group % COLS) - (COLS - 1) / 2) * tw * 1.24
      const gy = h / 2 + (Math.floor(t.group / COLS) - (KEEP / COLS - 1) / 2) * th * 1.24
      return {
        x: (tw / 2 + t.u * (w - tw)) * (1 - k) + gx * k,
        y: (th / 2 + t.v * (h - th)) * (1 - k) + gy * k,
        turn: t.turn * (1 - k), size: t.big * (1 - k) + k, k,
      }
    }

    let near = false
    const tick = (_: number, delta: number) => {
      if (!near || document.hidden) return
      const dt = Math.min(delta, 34) / 1000
      const done = calm ? 1 : shrink.done
      c.clearRect(0, 0, w, h)
      const at = tiles.map(t => spot(t, done))
      tiles.forEach((t, i) => {
        // Neatly stacked tiles give way less than a loose heap.
        const dx = at[i].x + t.x - mouse.x
        const dy = at[i].y + t.y - mouse.y
        const d = Math.hypot(dx, dy) || 1
        const push = Math.max(0, 1 - d / (tw * 2.6)) * (5200 - at[i].k * 3300)
        t.vx += ((dx / d) * push - t.x * 95 - t.vx * 11) * dt
        t.vy += ((dy / d) * push - t.y * 95 - t.vy * 11) * dt
        t.x += t.vx * dt
        t.y += t.vy * dt
        at[i].x += t.x
        at[i].y += t.y
      })

      // Everything wired to everything, until it isn't.
      const mess = 1 - ease((done - 0.1) / 0.6)
      if (mess > 0) {
        c.lineWidth = 1.4
        c.strokeStyle = `rgb(10 10 11 / ${0.42 * mess})`
        c.beginPath()
        for (const [a, b, bend] of wires) {
          if (done >= tiles[a].gone || done >= tiles[b].gone) continue
          c.moveTo(at[a].x, at[a].y)
          c.quadraticCurveTo((at[a].x + at[b].x) / 2 + bend, (at[a].y + at[b].y) / 2 - bend, at[b].x, at[b].y)
        }
        c.stroke()
      }
      const tidy = ease((done - 0.72) / 0.25)
      if (tidy > 0) {
        c.lineWidth = 3
        c.strokeStyle = '#FF4D2E'
        c.beginPath()
        for (let r = 0; r < KEEP / COLS; r++) {
          const y = h / 2 + (r - (KEEP / COLS - 1) / 2) * th * 1.24
          const half = (COLS / 2) * tw * 1.24 - tw * 0.6
          c.moveTo(w / 2 - half, y)
          c.lineTo(w / 2 - half + half * 2 * tidy, y)
        }
        c.stroke()
      }

      for (const kept of [false, true]) {
        tiles.forEach((t, i) => {
          if (t.kept !== kept || done >= t.gone) return
          const p = at[i]
          const fold = t.kept ? 0 : ease((done - t.gone + 0.2) / 0.2)
          const home = at[t.group * COPIES]
          const over = t.kept && p.k > 0.98 && Math.abs(mouse.x - p.x) < tw * 0.62 && Math.abs(mouse.y - p.y) < th * 0.62
          const size = p.size * (1 - fold * 0.45) * (over ? 1.3 : 1)
          c.save()
          c.translate(p.x + (home.x - p.x) * fold, p.y + (home.y - p.y) * fold)
          c.rotate(p.turn * (1 - fold))
          c.globalAlpha = 1 - fold * 0.5
          // A thin rim keeps overlapping black tiles apart.
          c.fillStyle = '#F5F5F0'
          c.fillRect((-tw / 2) * size - 1.5, (-th / 2) * size - 1.5, tw * size + 3, th * size + 3)
          c.drawImage(sprites[t.group], (-tw / 2) * size, (-th / 2) * size, tw * size, th * size)
          c.restore()
        })
      }
    }

    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      Object.assign(mouse, { x: e.clientX - r.left, y: e.clientY - r.top })
    }
    const leave = () => Object.assign(mouse, { x: -1e4, y: -1e4 })
    const kick = (e: PointerEvent) => {
      move(e)
      const now = tiles.map(t => spot(t, shrink.done))
      tiles.forEach((t, i) => {
        const dx = now[i].x - mouse.x
        const dy = now[i].y - mouse.y
        const d = Math.hypot(dx, dy) || 1
        const force = 1500 * Math.exp(-d / (w * 0.28))
        t.vx += (dx / d) * force
        t.vy += (dy / d) * force
      })
    }
    const seen = new IntersectionObserver(([e]) => { near = e.isIntersecting }, { rootMargin: '10%' })
    seen.observe(canvas)
    const sized = new ResizeObserver(resize)
    sized.observe(canvas)
    resize()
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerleave', leave)
    canvas.addEventListener('pointerdown', kick)
    canvas.addEventListener('pointerup', e => { if (e.pointerType === 'touch') leave() })
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      seen.disconnect()
      sized.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave)
      canvas.removeEventListener('pointerdown', kick)
    }
  }, [shrink])

  return <canvas ref={ref} role="img" aria-label="200 tangled tiles of code, one for every 1,000 lines, folding into 50 neat ones" />
}
