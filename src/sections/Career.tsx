import { useRef, useState } from 'react'
import { Mark } from '../brand'
import { gsap, SplitText, useScene } from '../motion'
import Refactor from './Refactor'

/** What the train carries. Every number is from the resume or a finished project. */
const cargo = [
  { big: '100,000+', small: 'people on the platform I led the frontend for', from: 'Zeb', paint: 'orange' },
  { big: '25%', small: 'more efficient operations, with live updates', from: 'Zeb', paint: 'black' },
  { big: 'Team lead', small: 'for the frontend engineers', from: 'Zeb', paint: 'grey' },
  { big: '1 million', small: 'people using the app I helped modernise', from: 'Avasoft', paint: 'black' },
  { big: '2,000', small: 'US stores running it', from: 'Avasoft', paint: 'orange' },
  { big: '150,000', small: 'lines of code we didn’t need', from: 'Avasoft', paint: 'grey' },
  { big: '40%', small: 'fewer export errors', from: 'Avasoft', paint: 'black' },
  { big: '5 minutes', small: 'for a building quote that took 3 hours', from: 'innestolabs', paint: 'orange' },
  { big: '37 pages', small: 'and five businesses, in one website', from: 'innestolabs', paint: 'black' },
  { big: '100 / 100', small: 'for accessibility on that site', from: 'innestolabs', paint: 'grey' },
]
const stints = [
  { who: 'Avasoft', when: 'Feb 2023 to Aug 2025', months: 31 },
  { who: 'Zeb', when: 'Sept 2025 to Feb 2026', months: 6 },
  { who: 'On my own', when: 'Mar 2026 to now', months: 10 },
]

export default function Career() {
  const count = useRef<HTMLSpanElement>(null)
  const shrink = useRef({ done: 0 }).current
  const [done, setDone] = useState(false)
  const root = useScene<HTMLElement>((el, wide) => {
    const train = el.querySelector<HTMLElement>('.train')!
    const n = { v: 200000 }
    const show = () => {
      shrink.done = (200000 - n.v) / 150000
      count.current!.textContent = (Math.round(n.v / 1000) * 1000).toLocaleString('en-US')
      setDone(shrink.done > 0.995)
    }
    show()
    const restore = () => { shrink.done = 1; setDone(true); count.current!.textContent = '50,000' }

    if (!wide) {
      el.style.height = ''
      gsap.timeline({ scrollTrigger: { trigger: '.loc', start: 'top 25%', end: 'bottom bottom', scrub: 0.6 }, defaults: { ease: 'none' } })
        .to(n, { v: 50000, duration: 0.62, ease: 'sine.inOut', onUpdate: show }, 0)
        .to({}, { duration: 0.38 })
      gsap.fromTo(train, { x: () => innerWidth * 0.3 }, { x: () => innerWidth * 0.8 - train.offsetWidth, ease: 'none', scrollTrigger: { trigger: '.rail', start: 'top 95%', end: 'top 12%', scrub: 0.6, invalidateOnRefresh: true } })
      return restore
    }

    const track = el.querySelector<HTMLElement>('.track')!
    const travel = () => track.offsetWidth - innerWidth
    const size = () => { el.style.height = `${travel() + innerHeight}px` }
    size()
    addEventListener('resize', size)
    // The refactor stands still on screen while the number falls, and for a good while after it lands on 50,000.
    const loc = el.querySelector<HTMLElement>('.loc')!
    const still = loc.querySelector<HTMLElement>('.loc-still')!
    const hold = () => {
      const past = -(loc.offsetLeft + Number(gsap.getProperty(track, 'x')))
      const spare = loc.offsetWidth - still.offsetWidth
      gsap.set(still, { x: Math.max(0, Math.min(spare, past)) })
      const k = Math.max(0, Math.min(1, (past + innerWidth * 0.12) / (spare * 0.62 + innerWidth * 0.12)))
      const v = 200000 - 150000 * k * k * (3 - 2 * k)
      if (v !== n.v) { n.v = v; show() }
    }
    const slide = gsap.to(track, {
      x: () => -travel(), ease: 'none', onUpdate: hold,
      scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
    })
    // The strategy bar fills one stint at a time, in step with the panel being read.
    const strategy = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
    })
    const starts = ['.loc', '.freight', '.solo'].map(s => el.querySelector<HTMLElement>(s)!.offsetLeft / track.offsetWidth)
    el.querySelectorAll('.stint b').forEach((bar, i) => {
      strategy.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: (starts[i + 1] ?? 1) - starts[i] }, starts[i])
    })

    const along = (trigger: string, start: string, end: string) =>
      ({ trigger, containerAnimation: slide, start, end, scrub: 0.4 })
    hold()
    gsap.fromTo(train, { x: () => innerWidth * 0.12 }, { x: () => innerWidth * 1.35 - train.offsetWidth, ease: 'none', scrollTrigger: along('.freight', 'left right', 'right left') })
    const split = new SplitText(el.querySelectorAll('.panel h3'), { type: 'words' })
    split.words.forEach(word => gsap.from(word, {
      y: 70, rotation: 5, autoAlpha: 0, ease: 'power2.out',
      scrollTrigger: { trigger: word, containerAnimation: slide, start: 'left 98%', end: 'left 80%', scrub: 0.4 },
    }))
    return () => {
      removeEventListener('resize', size)
      el.style.height = ''
      gsap.set(still, { clearProps: 'transform' })
      split.revert()
      restore()
    }
  })

  return (
    <section className="career" id="career" data-tone="career" ref={root}>
      <div className="career-stage">
        <div className="track">
          <div className="panel panel-intro">
            <h2>3.5 years of shipping, in three stints.</h2>
          </div>

          <div className="panel loc">
            <div className="loc-still">
            <div>
              <p className="loc-count"><span ref={count}>50,000</span></p>
              <h3>lines of React, down from 200,000</h3>
              <p>
                I helped modernise an enterprise app used by about a million people across 2,000 US stores.
                Lazy loading, code splitting and Jest tests made it faster and kept it standing.
              </p>
              <p className="when">Software Engineer, Avasoft, 2023 to 2025</p>
            </div>
            <figure className="loc-tiles">
              <Refactor shrink={shrink} />
              <figcaption>{done ? '200 tiles are now 50. One tile is 1,000 lines.' : 'One tile is 1,000 lines. Give them a push.'}</figcaption>
            </figure>
            </div>
          </div>

          <div className="panel pulse">
            <h3>40% fewer export errors</h3>
            <p>
              I built a PDF export that prints live dashboards exactly as they look on screen, and the Node.js
              and Express APIs behind the reports, shipped to AWS through CI/CD.
            </p>
            <p className="when">Software Engineer, Avasoft, 2023 to 2025</p>
          </div>

          <div className="panel freight">
            <div>
              <h3>Led frontend engineers on a live rail and shipping platform</h3>
              <p>
                More than 100,000 people use it. I owned the React and TypeScript architecture and the code reviews.
                Real-time updates over WebSockets made operations 25% more efficient.
              </p>
              <p className="when">Senior Software Engineer, Zeb, 2025 to 2026</p>
            </div>
            <div className="rail">
              <div className="train">
                <div className="engine" aria-hidden="true"><i className="cab" /><Mark /><i className="lamp" /></div>
                <ul>
                  {cargo.map(({ big, small, from, paint }) => (
                    <li key={big} data-paint={paint}>
                      <div className="box"><strong>{big}</strong><span>{small}</span><em>{from}</em></div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="panel solo">
            <h3>Now I run the whole team: scope, price, build, deploy</h3>
            <div className="solo-text">
              <div>
                <p>
                  I work directly with business owners, as innestolabs. The latest design is a web app with four roles
                  for a retailer with several shops.
                </p>
                <p className="when">Freelance Full Stack Engineer, March 2026 to now</p>
              </div>
              <p className="study">
                <strong>MCA</strong>, PSG College of Arts &amp; Science<br />
                2021 to 2023<br />
                <strong>BCA</strong>, St. Joseph College of Arts &amp; Science<br />
                2018 to 2021
              </p>
            </div>
          </div>
        </div>
        <ol className="strategy">
          {stints.map(s => (
            <li className="stint" key={s.who} style={{ flexGrow: s.months }}>
              <span><strong>{s.who}</strong> {s.when}</span><i><b /></i>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
