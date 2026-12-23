import { useRef } from 'react'
import { gsap, rise, useScene } from '../motion'

const clock = (s: number) =>
  `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(Math.floor(s) % 60).padStart(2, '0')}`

export default function Empire() {
  const digits = useRef<HTMLSpanElement>(null)
  const root = useScene<HTMLElement>((el, wide) => {
    const time = { s: 10800 }
    const show = () => { digits.current!.textContent = clock(time.s) }
    show()
    const timer = el.querySelector<HTMLElement>('.empire-timer')!
    const offset = (axis: 'x' | 'y') => () => {
      let x = timer.offsetWidth / 2
      let y = timer.offsetHeight / 2
      for (let n: HTMLElement | null = timer; n && !n.classList.contains('scene-stage'); n = n.offsetParent as HTMLElement) {
        x += n.offsetLeft
        y += n.offsetTop
      }
      return axis === 'x' ? innerWidth / 2 - x : innerHeight / 2 - y
    }
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
    })
      .fromTo(timer, { x: offset('x'), y: offset('y'), scale: wide ? 2.5 : 1.25 },
        { x: 0, y: 0, scale: 1, duration: 0.24, ease: 'power2.inOut' }, 0.46)
      .to(time, { s: 299, duration: 0.5, ease: 'power2.inOut', onUpdate: show }, 0.02)
      .fromTo('.empire-shot', { yPercent: 130, rotationX: 68, rotationZ: -7, scale: 0.8 },
        { yPercent: 0, rotationX: 0, rotationZ: 0, scale: 1, duration: 0.42, ease: 'power2.out' }, 0.48)
      .to('.empire-shot', { rotationY: -5, duration: 0.12 }, 0.9)
    rise(tl, el.querySelectorAll('.rise'), 0.66)
    return () => { digits.current!.textContent = clock(299) }
  })

  return (
    <section className="empire scene" id="work" data-tone="dark" ref={root}>
      <div className="scene-stage work-grid">
        <div className="work-copy">
          <p className="empire-timer">
            <span className="empire-digits" ref={digits}>0:04:59</span>
            <span className="empire-label">to quote one building job</span>
          </p>
          <h2 className="rise">Empire Constructions</h2>
          <p className="rise">
            Quoting a job took three hours of calls between site, office and supplier. We built a website
            around a cost estimator that holds every rate, and a quote now takes under five minutes.
          </p>
          <p className="work-stack rise">React, TypeScript, Node.js. Live since 2026.</p>
          <div className="work-links rise">
            <a className="button" href="https://empireconstructions.in/" target="_blank" rel="noopener">Open the live site</a>
            <a className="text-link" href="https://innestolabs.com/work/construction-cost-estimator" target="_blank" rel="noopener">Read the case study</a>
          </div>
        </div>
        <div className="work-visual">
          <img className="empire-shot" src="/work/empire.webp" width="1800" height="1125" loading="lazy"
            alt="Empire Constructions homepage with its building cost calculator" />
        </div>
      </div>
    </section>
  )
}
