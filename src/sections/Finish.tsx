import { useState } from 'react'
import { gsap, reach, scroller, useScene } from '../motion'
import { lapTime, run, view } from '../gl/view'

export default function Finish() {
  const [time, setTime] = useState({ total: 0, sectors: [0, 0, 0], reaction: 0, jumped: false })
  const root = useScene<HTMLElement>(el => {
    const stop = () => {
      if (run.finish || !run.start) return
      run.finish = performance.now()
      const total = run.finish - run.start
      const one = run.sectors[0] ? run.sectors[0] - run.start : total / 3
      const two = run.sectors[1] ? run.sectors[1] - run.start - one : (total - one) / 2
      setTime({ total, sectors: [one, two, total - one - two], reaction: run.reaction, jumped: run.jumped })
    }
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom bottom', scrub: 0.6 },
    })
      .to(view, { past: 1, duration: 0.001 }, 0)
      .to(view, { flag: 1, duration: 0.62 }, 0.1)
      .call(stop, [], 0.4)
      .fromTo('.finish-stage > *', { opacity: 0, y: 60 }, { opacity: 1, y: 0, stagger: 0.04, duration: 0.1, ease: 'power2.out' }, 0.66)
      .to({}, { duration: 0.06 }, 0.94)
    return reach(tl, el.querySelector<HTMLElement>('.finish-stage')!, 0.8, 1, () => 1)
  })
  return (
    <section className="finish" data-tone="contact" ref={root}>
      <div className="finish-stage">
        <h2>Your lap of this site</h2>
        <p className="finish-time">{lapTime(time.total)}</p>
        <dl>
          {['Hero to studio', 'The circuit', 'Career'].map((name, i) => (
            <div key={name}><dt>{name}</dt><dd>{lapTime(time.sectors[i])}</dd></div>
          ))}
          <div><dt>Reaction at the lights</dt><dd>{time.jumped ? 'Jump start' : time.reaction ? `${(time.reaction / 1000).toFixed(3)} s` : 'Not taken'}</dd></div>
        </dl>
        <button className="text-link" type="button" onClick={() => scroller.lenis?.scrollTo(0, { duration: 2.4 })}>Go again</button>
      </div>
    </section>
  )
}
