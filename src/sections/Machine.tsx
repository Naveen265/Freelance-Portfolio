import { Fragment, useEffect, useRef, useState } from 'react'
import { calm, gsap, reach, ScrollTrigger, scroller, SplitText, useScene } from '../motion'
import { hand, KEY, lapTime, pickChip, view } from '../gl/view'
import { chips, zones } from '../stack'

const FIRST = 0.25
const EACH = 0.1
/** The key, five zones, then the whole board. */
const STEPS = zones.length + 2
const LAST = FIRST + (STEPS - 1) * EACH
const middle = (step: number) => (step === STEPS - 1 ? LAST + 0.06 : FIRST + (step + 0.62) * EACH)

export default function Machine() {
  const trigger = useRef<ScrollTrigger>(undefined)
  const [picked, setPicked] = useState(-1)
  /** Time to rebuild the board by hand: null before a scatter, 0 while it is running. */
  const [rebuilt, setRebuilt] = useState<number | null>(null)
  const [loose, setLoose] = useState(0)
  const started = useRef(0)
  const touch = matchMedia('(pointer: coarse)').matches

  // Lets Nioh know to keep out of the way.
  useEffect(() => {
    document.documentElement.classList.toggle('rebuilding', rebuilt === 0)
    return () => document.documentElement.classList.remove('rebuilding')
  }, [rebuilt])

  const root = useScene<HTMLElement>(el => {
    const about = el.querySelector<HTMLElement>('.about')!
    const split = new SplitText(about.querySelector('h2'), { type: 'lines', mask: 'lines' })
    gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 75%', end: 'top 5%', scrub: 0.6 } })
      .from(split.lines, { yPercent: 110, stagger: 0.12, duration: 0.5, ease: 'power3.out' }, 0)
      .from([...about.children].slice(1), { opacity: 0, y: 40, stagger: 0.12, duration: 0.4, ease: 'power2.out' }, 0.45)
    const cards = gsap.utils.toArray<HTMLElement>('.step', el)
    const tabBar = el.querySelector<HTMLElement>('.step-tabs')!
    const tabs = [...tabBar.children] as HTMLElement[]

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
    })
    trigger.current = tl.scrollTrigger
    tl.fromTo('.scene-stage', { '--shade': 0 }, { '--shade': 1, duration: 0.02 }, 0)
      .to(about, { opacity: 0, y: -50, duration: 0.025 }, 0.195)
      .to(view, { near: 1, duration: 0.055, ease: 'power2.inOut' }, 0.2)
      .to(view, { press: 1, duration: 0.022, ease: 'power2.in' }, FIRST + 0.045)
      .to(view, { press: 0, duration: 0.02, ease: 'power2.out' }, FIRST + 0.075)
      .fromTo([tabBar, '.step-what'], { opacity: 0 }, { opacity: 1, duration: 0.02 }, FIRST + EACH - 0.01)

    cards.forEach((card, i) => {
      const at = FIRST + i * EACH
      tl.fromTo(card, { opacity: 0, y: 46 }, { opacity: 1, y: 0, duration: 0.02, ease: 'power2.out' }, at)
      if (i > 0) {
        tl.to(view, { part: i, duration: 0.05, ease: 'power2.inOut' }, at - 0.032)
        tl.to(view, { signal: i, duration: 0.062 }, at - 0.02)
        tl.fromTo(tabs[i - 1], { '--on': 0 }, { '--on': 1, duration: 0.012 }, at)
      }
      if (i < STEPS - 1) {
        tl.to(card, { opacity: 0, y: -46, duration: 0.016, ease: 'power2.in' }, at + EACH - 0.018)
        if (i > 0) tl.to(tabs[i - 1], { '--on': 0, duration: 0.012 }, at + EACH - 0.012)
      }
    })
    tl.to([cards[STEPS - 1], tabBar, '.step-what'], { opacity: 0, duration: 0.018 }, 0.975)
      .to(view, { board: 0, duration: 0.02 }, 0.978)
      .to('.scene-stage', { '--shade': 0, duration: 0.02 }, 0.978)
      .to({}, { duration: 0.002 }, 0.998)

    // An explanation belongs to the step it was asked for in.
    let step = 0
    const follow = () => {
      const now = Math.round(view.part)
      if (now !== step) pickChip(-1)
      step = now
    }
    gsap.ticker.add(follow)
    const undo = [
      () => gsap.ticker.remove(follow),
      reach(tl, about, 0, 0.2, () => 0.05),
      reach(tl, cards[STEPS - 1], LAST + 0.01, 0.98, () => middle(STEPS - 1)),
      reach(tl, tabBar, FIRST + EACH - 0.01, 0.98, t => middle(Math.max(0, tabs.indexOf(t as HTMLElement)) + 1)),
    ]
    return () => {
      undo.forEach(u => u())
      split.revert()
    }
  })

  // The board is drawn on the canvas behind the page, so the section passes the visitor's hand on to it.
  useEffect(() => {
    if (calm) return
    const el = root.current!
    const place = (e: { clientX: number; clientY: number }) => {
      hand.x = e.clientX / innerWidth
      hand.y = e.clientY / innerHeight
    }
    const onPage = (e: Event) => !(e.target as Element).closest('a, button')
    // Swiping scrolls on a phone, so chips can only be picked up there once the whole board is in view.
    const canGrab = (type: string) => type !== 'touch' || view.part > 5.9

    let lift = 0
    const move = (e: PointerEvent) => {
      place(e)
      hand.over = e.pointerType !== 'touch' && onPage(e)
      if (hand.held >= 0) return
      if (e.pointerType === 'touch') return
      const over = onPage(e) ? hand.hit(hand.x, hand.y) : -1
      if (over >= 0) pickChip(over)
      el.style.cursor = over === KEY ? 'pointer' : over >= 0 ? 'grab' : ''
    }
    const down = (e: PointerEvent) => {
      if (e.button || !onPage(e)) return
      place(e)
      // A finger can't hover, so a tap on a sheet holds it out for a while.
      hand.over = true
      clearTimeout(lift)
      if (e.pointerType === 'touch') lift = window.setTimeout(() => { hand.over = false }, 3200)
      const over = hand.hit(hand.x, hand.y)
      if (over >= 0) pickChip(over)
      if (over === KEY || (over >= 0 && canGrab(e.pointerType))) hand.grab(over)
      if (hand.held >= 0) {
        el.setPointerCapture(e.pointerId)
        el.style.cursor = 'grabbing'
      }
    }
    const up = () => {
      if (hand.held >= 0) hand.drop()
      el.style.cursor = ''
    }
    // Tapping the key does what it says: the signal sets off and the page follows it.
    const tap = (e: MouseEvent) => {
      if (onPage(e) && view.part < 0.5 && hand.hit(e.clientX / innerWidth, e.clientY / innerHeight) === KEY) setTimeout(() => jump(1, 2.2), 180)
    }
    const hold = (e: TouchEvent) => {
      const t = e.touches[0]
      if (e.touches.length === 1 && onPage(e) && canGrab('touch') && hand.hit(t.clientX / innerWidth, t.clientY / innerHeight) >= 0) e.preventDefault()
    }
    const show = () => setPicked(hand.chip)
    const gone = () => { hand.over = false; hand.sheet = -1 }
    // The word lights up with its sheet.
    // SplitText leaves copies of the words behind, so they are found by number, not by order.
    const say = (e: Event) => el.querySelectorAll<HTMLElement>('.does').forEach(word => { word.dataset.on = String(Number(word.dataset.sheet) === (e as CustomEvent<number>).detail) })
    const point = (e: PointerEvent) => { hand.sheet = Number((e.target as Element).closest<HTMLElement>('.does')?.dataset.sheet ?? -1) }
    el.addEventListener('pointerover', point)
    addEventListener('sheet', say)
    el.addEventListener('pointerleave', gone)
    const count = () => {
      setLoose(chips.length - hand.plugged)
      if (hand.plugged === chips.length && started.current) {
        setRebuilt(performance.now() - started.current)
        started.current = 0
      }
    }
    addEventListener('chip', show)
    addEventListener('plugged', count)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    el.addEventListener('click', tap)
    el.addEventListener('touchstart', hold, { passive: false })
    return () => {
      clearTimeout(lift)
      removeEventListener('sheet', say)
      el.removeEventListener('pointerleave', gone)
      el.removeEventListener('pointerover', point)
      removeEventListener('chip', show)
      removeEventListener('plugged', count)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('click', tap)
      el.removeEventListener('touchstart', hold)
    }
  }, [root, touch])

  const jump = (step: number, duration = 1.1) => {
    const t = trigger.current
    if (t) scroller.lenis?.scrollTo(t.start + (t.end - t.start) * middle(step), { duration })
  }
  const scatter = () => {
    hand.scatter()
    pickChip(-1)
    started.current = performance.now()
    setRebuilt(0)
  }
  const gather = () => {
    started.current = 0
    setRebuilt(null)
    hand.gather()
  }

  return (
    <section className="machine scene" id="about" data-tone="dark" ref={root}>
      <span className="stack-anchor" id="stack" style={{ top: `calc((100% - 100vh) * ${FIRST + 0.03})` }} />
      <div className="scene-stage">
        <div className="about">
          <h2>
            I {['design', 'build', 'ship'].map((word, i) => (
              <Fragment key={word}>
                {['', ', ', ' and '][i]}
                <span className="does" data-sheet={i}>{word}</span>
              </Fragment>
            ))} web apps people rely on every day.
          </h2>
          <p>
            In 3.5 years I’ve led frontend engineers on a platform more than 100,000 people use, and worked on another
            with about a million users. Now I build for business owners and startups, with AI in my workflow every day.
          </p>
          <div className="about-links">
            <a className="button" href="#work">See the work</a>
            <button className="button button-paper" type="button" onClick={() => dispatchEvent(new Event('book-call'))}>Book a 30-minute call</button>
          </div>
        </div>
        <div className="steps">
          <div className="step">
            <h2>You tap a button.</h2>
            <p>It feels instant. Here is everything that happens next, and what I use to build it.</p>
          </div>
          {zones.map(zone => (
            <article className="step" key={zone.tab}>
              <h3>{zone.title}</h3>
              <p>{zone.copy}</p>
              <p className="step-list">{zone.rows.flat().map(c => c.name).join(', ')}</p>
            </article>
          ))}
          <div className="step step-all">
            <h3>Everything I build with</h3>
            <ul className="step-names">
              {chips.map((c, i) => (
                <li key={c.name}>
                  <button
                    type="button" aria-pressed={picked === i}
                    onPointerEnter={() => pickChip(i)} onFocus={() => pickChip(i)} onClick={() => pickChip(i)}
                  >{c.name}</button>
                </li>
              ))}
            </ul>
            <div className="step-play">
              {loose > 0
                ? <button className="text-link" type="button" onClick={gather}>Put them back for me</button>
                : <button className="button" type="button" onClick={scatter}>Scatter the chips</button>}
              {rebuilt !== null && (
                <p role="status">{rebuilt ? `You rebuilt it in ${lapTime(rebuilt)}` : `${loose} left to plug in`}</p>
              )}
            </div>
          </div>
        </div>
        <p className="step-what" role="status">
          {picked >= 0
            ? <span><strong>{chips[picked].name}.</strong> {chips[picked].what}</span>
            : <span className="step-hint">{touch ? 'Tap any chip to see what it does.' : 'Grab any chip. Pull it out, throw it, plug it back in.'}</span>}
        </p>
        <div className="step-tabs">
          {[...zones.map(z => z.tab), 'Everything'].map((name, i) => (
            <button key={name} type="button" onClick={() => jump(i + 1)}>{name}</button>
          ))}
        </div>
      </div>
    </section>
  )
}
