import { useEffect, useRef } from 'react'
import { calm, fontsReady, gsap, useScene } from '../motion'
import { view } from '../gl/view'

type Letter = { el: HTMLElement; slope: number }

/**
 * Sets a word to exactly fill its row at a target cap height by solving for the
 * font's width axis, then lets letters near the pointer widen while the rest give way.
 */
function kineticRow(row: HTMLElement, capRatio: number) {
  const els = [...row.querySelectorAll<HTMLElement>('b')]
  const letters: Letter[] = els.map(el => ({ el, slope: 0 }))
  let base = 100
  let centres: number[] = []
  const setWidth = (el: HTMLElement, w: number) => { el.style.fontStretch = `${w.toFixed(1)}%` }

  function fit() {
    const total = row.clientWidth
    row.style.fontSize = '100px'
    const measure = (w: number) => els.map(el => { setWidth(el, w); return el.getBoundingClientRect().width / 100 })
    const at60 = measure(60)
    const at140 = measure(140)
    letters.forEach((l, i) => { l.slope = (at140[i] - at60[i]) / 80 })
    const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
    const slope = letters.reduce((s, l) => s + l.slope, 0)
    const rest = sum(at60) - slope * 60
    const wanted = (innerHeight * capRatio) / 0.7
    base = Math.min(128, Math.max(56, (total / wanted - rest) / slope))
    row.style.fontSize = `${total / (rest + slope * base)}px`
    els.forEach(el => setWidth(el, base))
    const box = row.getBoundingClientRect()
    centres = els.map(el => { const r = el.getBoundingClientRect(); return r.left - box.left + r.width / 2 })
  }

  function lean(x: number, strength: number) {
    const reach = row.clientWidth * 0.16
    const pull = centres.map(c => Math.exp(-(((x - c) / reach) ** 2)))
    const weight = letters.reduce((s, l) => s + l.slope, 0)
    const mean = letters.reduce((s, l, i) => s + l.slope * pull[i], 0) / weight
    const room = Math.min(base - 50, 150 - base, 34)
    letters.forEach((l, i) => setWidth(l.el, base + (pull[i] - mean) * room * strength))
  }
  return { fit, lean }
}

const letters = (word: string) => [...word].map((c, i) => <b key={i}><i>{c}</i></b>)

export default function Hero() {
  const back = useRef<HTMLDivElement>(null)

  const root = useScene<HTMLElement>((el, wide) => {
    const rows = [
      kineticRow(back.current!, wide ? 0.235 : 0.2),
      kineticRow(el.querySelector('.hero-front')!, wide ? 0.17 : 0.13),
    ]
    const fit = () => rows.forEach(r => r.fit())
    fit()
    addEventListener('resize', fit)

    const pointer = { x: innerWidth / 2, on: 0 }
    const aim = { x: innerWidth / 2, on: 0 }
    const move = (e: PointerEvent) => { aim.x = e.clientX; aim.on = scrollY < innerHeight ? 1 : 0 }
    addEventListener('pointermove', move, { passive: true })
    const tick = () => {
      pointer.x += (aim.x - pointer.x) * 0.09
      pointer.on += (aim.on - pointer.on) * 0.07
      if (scrollY < innerHeight && Math.abs(aim.x - pointer.x) + Math.abs(aim.on - pointer.on) * 100 > 0.3) {
        rows.forEach(r => r.lean(pointer.x, pointer.on))
      }
    }
    if (wide) gsap.ticker.add(tick)

    const backLetters = back.current!.querySelectorAll('b')
    const frontLetters = el.querySelectorAll('.hero-front b')
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
    })
      .to(view, { push: 1, duration: 1 }, 0)
      .to(view, { toNk: 1, duration: 0.86, ease: 'power1.inOut' }, 0.14)
      .to(backLetters, { yPercent: -260, duration: 0.6, stagger: { each: 0.04, from: 'center' }, ease: 'power2.in' }, 0.05)
      .to(frontLetters, {
        xPercent: i => (i - 3) * 90, yPercent: i => 40 + Math.abs(i - 3) * 30, rotation: i => (i - 3) * 9,
        autoAlpha: 0, duration: 0.42, ease: 'power2.in',
      }, 0)
      .to('.hero-side', { autoAlpha: 0, y: -60, duration: 0.2 }, 0)
      .to(view, { toBlack: 1, duration: 0.42, ease: 'power1.inOut' }, 0.3)

    return () => {
      removeEventListener('resize', fit)
      removeEventListener('pointermove', move)
      gsap.ticker.remove(tick)
    }
  })

  useEffect(() => {
    if (calm) return
    let live = true
    let intro: gsap.core.Timeline | undefined
    const play = () => {
      document.documentElement.classList.add('is-ready')
      intro = gsap.timeline()
        .from('.hero-back i', { yPercent: 115, duration: 1.1, stagger: 0.05, ease: 'expo.out' }, 0.1)
        .from('.hero-front i', { yPercent: 115, duration: 1.1, stagger: 0.045, ease: 'expo.out' }, 0.45)
        .to(view, { build: 1.6, duration: 2.2, ease: 'none' }, 0.25)
        .fromTo('.hero-side > *', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.7, stagger: 0.1, ease: 'power2.out' }, 1.3)
    }
    Promise.all([fontsReady, new Promise(r => {
      addEventListener('stage-ready', r, { once: true })
      setTimeout(r, 4000)
    })]).then(() => requestAnimationFrame(() => live && play()))
    return () => {
      live = false
      intro?.revert()
    }
  }, [])

  return (
    <>
      <div className="hero-back name" ref={back} aria-hidden="true">{letters('NAVEEN')}</div>
      <section className="hero" id="top" data-tone="orange" ref={root}>
        <div className="hero-stage">
          <h1 className="sr-only">Naveen John Kennedy, full-stack developer and founder of innestolabs</h1>
          <img className="hero-still" src="/portrait.webp" alt="" />
          <div className="hero-side hero-left">
            <p>Full-stack developer in Chennai. Founder of innestolabs, a web and software studio.</p>
          </div>
          <div className="hero-side hero-right">
            <a className="button" href="#work">See the work</a>
          </div>
          <div className="hero-front name" aria-hidden="true">{letters('KENNEDY')}</div>
        </div>
      </section>
    </>
  )
}
