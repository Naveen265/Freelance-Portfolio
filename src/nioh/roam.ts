import { calm, gsap } from '../motion'

/**
 * Nioh's legs. The dog has the bottom left corner to itself, standing on whatever the page offers there (the surname,
 * the career timeline, the footer, the bottom of the window), and does dog things in it. It never leaves the page.
 */
type Act = 'sit' | 'walk' | 'run' | 'sniff' | 'bow' | 'scratch' | 'sleep' | 'hop'
type Span = [number, number]

/** Cells of public/nioh/poses.webp. The first four are the walk. */
const CELL: Partial<Record<Act, number>> = { sniff: 4, bow: 5, scratch: 6, sleep: 7, hop: 0 }
const SLEEPY = 22_000
const between = (a: number, b: number) => a + Math.random() * (b - a)

export function roam(el: HTMLElement, says: HTMLElement) {
  const root = document.documentElement
  const now = () => performance.now()
  const dog = { x: 0, y: 0, act: 'sit' as Act, until: now() + 5000, target: 0, facing: -1, step: 0, placed: false }
  const hop = { from: 0, to: 0, at: 0 }
  const mouse = { x: -1e4, y: -1e4, at: -1e9 }
  let ground = innerHeight
  let spans: Span[] = []
  let size = 90
  let label = 90
  let busy = false
  let talking = false
  let crowded = false
  let shown = false
  let stirred = now()
  let surveyed = 0
  let after: Act | undefined

  const cell = (n: number) => {
    el.style.setProperty('--col', String(n % 4))
    el.style.setProperty('--row', String(Math.floor(n / 4)))
  }
  const set = (act: Act, ms = 0) => {
    dog.act = act
    dog.until = now() + ms
    el.dataset.act = act
    if (act in CELL) cell(CELL[act]!)
  }
  const show = (on: boolean) => {
    if (on === shown) return
    shown = on
    el.dataset.away = String(!on)
  }

  /** Stretches of a strip of the window that hold no words and no controls. Coordinates are for the dog's middle. */
  function clear(y: number, from: number, to: number, what: string): Span[] {
    const half = size * 0.58
    const taken: Span[] = []
    document.querySelectorAll<HTMLElement>(what).forEach(n => {
      const r = n.getBoundingClientRect()
      if (!r.width || r.bottom < y - size || r.top > y - 2 || r.right < 0 || r.left > innerWidth) return
      if (n.closest('.hero-front, .sr-only') || !n.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return
      taken.push([r.left - half - 6, r.right + half + 6])
    })
    taken.sort((a, b) => a[0] - b[0])
    const free: Span[] = []
    let x = from + half
    for (const [a, b] of [...taken, [to - half, 1e9] as Span]) {
      if (Math.min(a, to - half) - x > 8) free.push([x, Math.min(a, to - half)])
      x = Math.max(x, b)
    }
    return free
  }

  function survey() {
    surveyed = now()
    const phone = innerWidth <= 860
    const name = document.querySelector('.hero-front')
    const atTop = scrollY < innerHeight * 0.06 && name
    el.dataset.spot = atTop ? 'name' : 'page'
    size = el.offsetWidth || size
    label = el.querySelector<HTMLElement>('.nioh-label')?.offsetWidth || label
    // Only two things put Nioh away: the race, which fills the screen, and the chat, which has the dog in it.
    if (root.classList.contains('driving') || busy) return show(false)

    const edge = phone ? 8 : 24
    const zone: Span = [edge, edge + innerWidth * (phone ? 0.46 : 0.23)]
    crowded = false
    if (atTop) {
      ground = name.getBoundingClientRect().top + size * 0.03
      spans = [[zone[0] + size * 0.8, zone[1] - size / 2]]
    } else {
      let floor = innerHeight - (phone ? 6 : 10)
      document.querySelectorAll(phone ? '.strategy, .contact footer, .step-tabs' : '.strategy, .contact footer, .step-tabs, .step-what > *').forEach(n => {
        const r = n.getBoundingClientRect()
        if (r.height && r.top < floor && r.bottom > innerHeight * 0.6 && n.checkVisibility({ opacityProperty: true }) && Number(getComputedStyle(n.closest('.step-what') ?? n).opacity) > 0.3) floor = r.top + 2
      })
      ground = floor
      // Best is a stretch with nothing on it, then one with nothing to press, and otherwise the whole corner.
      const press = 'a, button, input, select, textarea'
      spans = clear(floor, ...zone, `main :is(${press}, h2, h3, p, li, dt, dd, label, small, figcaption)`)
      crowded = !spans.length
      if (crowded) spans = clear(floor, ...zone, `main :is(${press})`)
      if (!spans.length) spans = [[zone[0] + size / 2, zone[1] - size / 2]]
    }
    const here = spans.find(([a, b]) => dog.x >= a && dog.x <= b)
    if (!dog.placed || !shown) {
      const [a, b] = here ?? spans[0]
      dog.x = here ? dog.x : a + (b - a) * 0.1
      dog.y = ground
      dog.placed = true
      set('sit', between(3500, 6000))
      show(true)
    } else if (!here) {
      const near = spans.reduce((best, s) => (away(s) < away(best) ? s : best))
      dog.target = dog.x < near[0] ? near[0] + 4 : near[1] - 4
      if (dog.act !== 'hop') set(calm ? 'sit' : 'run')
      if (calm) dog.x = dog.target
    }
    if (calm) dog.y = ground
    else if (dog.act !== 'hop' && Math.abs(ground - dog.y) > 26) {
      Object.assign(hop, { from: dog.y, to: ground, at: now() })
      set('hop')
    }
  }
  const away = ([a, b]: Span) => (dog.x < a ? a - dog.x : dog.x > b ? dog.x - b : 0)

  function wander(run = false) {
    const [a, b] = spans.find(s => away(s) === 0) ?? spans[0] ?? [dog.x, dog.x]
    // A mouse low on the screen is worth following. Nioh stops short of it, out of the way.
    const chase = now() - mouse.at < 4000 && mouse.y > ground - size * 3.5 && Math.abs(mouse.x - dog.x) > size * 2.5 && Math.random() < 0.6
    const reach = Math.min(b - a, between(size * 1.2, size * 6))
    const goal = chase ? mouse.x - Math.sign(mouse.x - dog.x) * size * 1.4 : dog.x + (Math.random() < 0.5 ? -1 : 1) * reach
    dog.target = Math.max(a, Math.min(b, goal))
    if (Math.abs(dog.target - dog.x) < size * 0.6) dog.target = Math.max(a, Math.min(b, dog.x - (goal - dog.x)))
    if (Math.abs(dog.target - dog.x) < 12) return set('sit', between(3000, 6000))
    set(run || chase ? 'run' : 'walk')
  }

  function decide() {
    if (after) { const next = after; after = undefined; return set(next, between(2200, 3600)) }
    if (now() - stirred > SLEEPY) return set('sleep', 1e9)
    const r = Math.random()
    if (r < 0.52) { if (Math.random() < 0.4) after = 'sniff'; return wander() }
    if (r < 0.64) return set('sniff', between(2000, 3500))
    if (r < 0.74) return set('scratch', between(1800, 2800))
    if (r < 0.83) { after = undefined; return set('bow', between(1300, 2000)) }
    set('sit', between(3500, 6500))
  }

  /** Someone is reaching for the dog: stop, turn round, and wait to be clicked. */
  const wanted = () => el.matches(':hover, :focus-visible') || Math.hypot(mouse.x - dog.x, mouse.y - (dog.y - size / 2)) < size * 0.95

  function tick(_: number, delta: number) {
    const t = now()
    if (t - surveyed > 400) survey()
    if (!shown || document.hidden) return
    const dt = Math.min(delta, 50) / 1000
    if (!calm) {
      if (dog.act === 'hop') {
        const k = Math.min(1, (t - hop.at) / 520)
        const rise = Math.max(size * 0.7, (hop.from - hop.to) * 0.25)
        dog.y = hop.from + (hop.to - hop.from) * k * k * (3 - 2 * k) - Math.sin(k * Math.PI) * rise
        if (k === 1) { dog.y = hop.to; set('sit', between(900, 1800)) }
      } else {
        dog.y += (ground - dog.y) * Math.min(1, dt * 14)
        const stand = Math.min(spans[0][0] + size * 0.2, spans[0][1])
        if (talking && Math.abs(dog.x - stand) > 3) {
          dog.target = stand
          if (dog.act !== 'run' && dog.act !== 'walk') set('run')
        }
        if (talking && Math.abs(dog.x - stand) <= 3) { if (dog.act !== 'sit') { after = undefined; set('sit') } dog.until = t + 1200 }
        else if (!talking && wanted()) { if (dog.act !== 'sit') { after = undefined; set('sit') } dog.until = t + 1600 }
        else if (dog.act === 'walk' || dog.act === 'run') {
          const pace = size * (dog.act === 'run' ? 3.3 : 0.95)
          const left = dog.target - dog.x
          const move = Math.sign(left) * Math.min(Math.abs(left), pace * dt)
          dog.x += move
          if (move) dog.facing = Math.sign(move)
          // Feet move with distance covered, so they never slide.
          dog.step += Math.abs(move) / (size * (dog.act === 'run' ? 0.26 : 0.17))
          cell(Math.floor(dog.step) % 4)
          if (Math.abs(left) < 1) decide()
        } else if (dog.act === 'sleep') {
          if (t - stirred < 400) { after = undefined; set('bow', 1500) }
        } else if (t > dog.until) decide()
      }
    }
    const bounce = dog.act === 'walk' || dog.act === 'run' ? Math.abs(Math.sin(dog.step * Math.PI * 0.5)) * size * (dog.act === 'run' ? 0.09 : 0.025) : 0
    el.style.transform = `translate3d(${(dog.x - size / 2).toFixed(1)}px, ${(dog.y - size - bounce).toFixed(1)}px, 0)`
    el.style.setProperty('--facing', String(dog.facing))
    says.style.translate = `${(dog.x + size * 0.62).toFixed(1)}px calc(${(dog.y - size * 0.3).toFixed(1)}px - 100%)`
    // The label goes on whichever side has room for it, or nowhere.
    const [a, b] = spans.find(s => away(s) < 2) ?? [dog.x, dog.x]
    const left = el.dataset.spot === 'name' || dog.x - a > label * 1.02
    const right = b - dog.x > label * 1.02
    el.dataset.side = crowded ? 'none' : left && (dog.x > innerWidth / 2 || !right) ? 'left' : right ? 'right' : 'none'
  }

  const stir = () => { stirred = now() }
  const move = (e: PointerEvent) => { if (e.pointerType !== 'touch') Object.assign(mouse, { x: e.clientX, y: e.clientY, at: now() }); stir() }
  let last = scrollY
  let ran = 0
  const scroll = () => {
    stir()
    // A quick scroll is a walk, as far as a dog is concerned.
    if (!calm && shown && now() - ran > 2600 && Math.abs(scrollY - last) > innerHeight * 0.35 && dog.act !== 'hop') { ran = now(); wander(true) }
    if (now() - ran > 400) last = scrollY
  }
  survey()
  addEventListener('pointermove', move, { passive: true })
  addEventListener('pointerdown', stir, { passive: true })
  addEventListener('keydown', stir)
  addEventListener('scroll', scroll, { passive: true })
  gsap.ticker.add(tick)
  return {
    /** While the chat is open the dog is in it, not out here. */
    away(on: boolean) { busy = on; survey() },
    /** Stop, sit and hold still while the speech bubble is up. */
    talk(on: boolean) { talking = on },
    /** Whether the bubble can open here without lying over anything to read or press. In the hero it may. */
    fits() {
      if (!shown || dog.act === 'hop') return false
      if (el.dataset.spot === 'name') return true
      const left = spans[0][0] + size * 0.6
      const bottom = ground - size * 0.3
      const [right, top] = [left + says.offsetWidth, bottom - says.offsetHeight]
      if (right > innerWidth - 8 || top < 90) return false
      return ![...document.querySelectorAll<HTMLElement>('main :is(a, button, input, select, textarea, h2, h3, p, li, dt, dd, label, figcaption, canvas)')].some(n => {
        const r = n.getBoundingClientRect()
        return r.width && r.right > left && r.left < right && r.bottom > top - 6 && r.top < bottom && n.checkVisibility({ opacityProperty: true, visibilityProperty: true })
      })
    },
    stop() {
      gsap.ticker.remove(tick)
      removeEventListener('pointermove', move)
      removeEventListener('pointerdown', stir)
      removeEventListener('keydown', stir)
      removeEventListener('scroll', scroll)
    },
  }
}
