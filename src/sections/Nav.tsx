import { useEffect, useRef, useState } from 'react'
import { Mark } from '../brand'
import { lapPath, line } from '../gl/lap'
import { run } from '../gl/view'
import { calm, gsap, ScrollTrigger, scroller } from '../motion'

const links = [
  ['#about', 'About'],
  ['#stack', 'Stack'],
  ['#studio', 'Studio'],
  ['#work', 'Work'],
  ['#career', 'Career'],
]
const REVS = 12

/** A steering-wheel display: scroll speed as revs and gears, and your place on the lap. */
function Dash() {
  const root = useRef<HTMLDivElement>(null)
  const [note, setNote] = useState('')

  useEffect(() => {
    if (calm) return
    const el = root.current!
    const leds = [...el.querySelectorAll<HTMLElement>('.revs i')]
    const gear = el.querySelector('.gear')!
    const kmh = el.querySelector('.kmh')!
    const dot = el.querySelector('circle')!
    const done = el.querySelector<SVGPathElement>('.map-done')!
    let speed = 0
    let lastY = scrollY
    let lastT = performance.now()
    let shown = ''
    const tick = () => {
      const now = performance.now()
      // Pixels a second, scaled so a firm flick of the wheel reads like a fast straight.
      const v = Math.min(340, (Math.abs(scrollY - lastY) / Math.max(4, now - lastT)) * 62)
      lastY = scrollY
      lastT = now
      speed += (v - speed) * (v > speed ? 0.12 : 0.045)
      if (speed < 0.5) speed = 0
      const at = Math.min(1, Math.max(0, scroller.lenis?.progress ?? 0))
      const g = speed < 4 ? 0 : Math.min(8, 1 + Math.floor(speed / 40))
      const revs = speed < 4 ? 0 : Math.round((((speed % 40) / 40) * 0.55 + (speed / 340) * 0.6) * REVS)
      const state = `${Math.round(speed)}|${at.toFixed(4)}`
      if (state === shown) return
      shown = state
      leds.forEach((led, i) => led.toggleAttribute('data-on', i < revs))
      gear.textContent = g ? String(g) : 'N'
      kmh.textContent = String(Math.round(speed))
      const p = line[Math.min(line.length - 1, Math.floor(at * line.length))]
      dot.setAttribute('cx', p.x.toFixed(1))
      dot.setAttribute('cy', p.y.toFixed(1))
      done.style.strokeDashoffset = String(1 - at)
    }
    gsap.ticker.add(tick)
    let timer = 0
    const react = () => {
      setNote(run.jumped ? 'Jump start' : `Reaction ${(run.reaction / 1000).toFixed(3)} s`)
      clearTimeout(timer)
      timer = window.setTimeout(() => setNote(''), 6000)
    }
    addEventListener('reaction', react)
    return () => {
      gsap.ticker.remove(tick)
      removeEventListener('reaction', react)
      clearTimeout(timer)
    }
  }, [])

  return (
    <div className="dash" ref={root} aria-hidden="true">
      <svg viewBox="-6 -28 170 162" className="map">
        <path d={lapPath} />
        <path className="map-done" d={lapPath} pathLength={1} />
        <circle r="8" cx={line[0].x} cy={line[0].y} />
      </svg>
      <div>
        <p className="revs">{Array.from({ length: REVS }, (_, i) => <i key={i} />)}</p>
        <p className="readout" hidden={Boolean(note)}><b className="gear">N</b><span><span className="kmh">0</span> km/h</span></p>
        {note && <p className="readout">{note}</p>}
      </div>
    </div>
  )
}

export default function Nav() {
  const [open, setOpen] = useState(false)
  const [tone, setTone] = useState('orange')

  useEffect(() => {
    const triggers = [...document.querySelectorAll<HTMLElement>('[data-tone]')].map(el =>
      ScrollTrigger.create({
        trigger: el,
        start: el.id === 'studio' ? 'top 22%' : 'top 40px',
        // The arrows reach the logo well before the hero has left.
        end: el.id === 'top' ? () => (el.offsetHeight - innerHeight) * (innerWidth > 860 ? 0.54 : 0.68) : 'bottom 40px',
        onToggle: self => {
          if (self.isActive) setTone(el.dataset.tone!)
          else if (el.id === 'top' && self.direction > 0) setTone('dark')
        },
      }))
    return () => triggers.forEach(t => t.kill())
  }, [])

  useEffect(() => {
    if (!open) return
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', close)
    return () => removeEventListener('keydown', close)
  }, [open])

  return (
    <>
    {/* iPhones colour the strip behind the clock like whatever is fixed at the very top of the page. */}
    <div className="clock" data-on={open ? 'dark' : tone} aria-hidden="true" />
    <header className="nav" data-on={open ? 'dark' : tone} data-open={open}>
      <a className="nav-home" href="#top" aria-label="Naveen John Kennedy, back to top">
        <Mark />
      </a>
      <Dash />
      <nav id="menu" aria-label="Main">
        {links.map(([href, label]) => (
          <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>
        ))}
        <a className="nav-cta" href="#contact" onClick={() => setOpen(false)}>Start a project</a>
      </nav>
      <button className="nav-toggle" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        {open ? 'Close' : 'Menu'}
      </button>
    </header>
    </>
  )
}
