import { useRef } from 'react'
import { gsap, SplitText, useScene } from '../motion'

const cargo = ['#FF4D2E', '#0A0A0B', '#0A0A0B', '#BDBDB6', '#0A0A0B', '#FF4D2E', '#0A0A0B', '#BDBDB6', '#0A0A0B']
const stints = [
  { who: 'Avasoft', when: 'Feb 2023 to Aug 2025', months: 31 },
  { who: 'Zeb', when: 'Sept 2025 to Feb 2026', months: 6 },
  { who: 'On my own', when: 'Mar 2026 to now', months: 10 },
]

export default function Career() {
  const count = useRef<HTMLSpanElement>(null)
  const root = useScene<HTMLElement>((el, wide) => {
    const lines = el.querySelectorAll('.loc-lines i')
    const n = { v: 200000 }
    const show = () => { count.current!.textContent = (Math.round(n.v / 1000) * 1000).toLocaleString('en-US') }
    show()
    const extra = [...lines].filter((_, i) => i % 4 !== 0)
    const restore = () => { count.current!.textContent = '50,000' }

    if (!wide) {
      el.style.height = ''
      gsap.timeline({ scrollTrigger: { trigger: '.loc', start: 'top 60%', end: 'bottom 70%', scrub: 0.6 }, defaults: { ease: 'none' } })
        .to(n, { v: 50000, onUpdate: show }, 0)
        .to(extra, { scaleX: 0, height: 0, marginBottom: 0, stagger: { amount: 0.4, from: 'random' } }, 0)
      gsap.fromTo('.train', { xPercent: 0 }, { xPercent: -50, ease: 'none', scrollTrigger: { trigger: '.freight', start: 'top bottom', end: 'bottom top', scrub: 0.6 } })
      return restore
    }

    const track = el.querySelector<HTMLElement>('.track')!
    const travel = () => track.offsetWidth - innerWidth
    const size = () => { el.style.height = `${travel() + innerHeight}px` }
    size()
    addEventListener('resize', size)
    const slide = gsap.to(track, {
      x: () => -travel(), ease: 'none',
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
    gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: along('.loc', 'left 34%', 'left -34%') })
      .to(n, { v: 50000, onUpdate: show }, 0)
      .to(extra, { scaleX: 0, height: 0, marginBottom: 0, stagger: { amount: 0.4, from: 'random' } }, 0)
    gsap.fromTo('.train', { x: 500 }, { x: -1500, ease: 'none', scrollTrigger: along('.freight', 'left right', 'right left') })
    const split = new SplitText(el.querySelectorAll('.panel h3'), { type: 'words' })
    split.words.forEach(word => gsap.from(word, {
      y: 70, rotation: 5, autoAlpha: 0, ease: 'power2.out',
      scrollTrigger: { trigger: word, containerAnimation: slide, start: 'left 98%', end: 'left 80%', scrub: 0.4 },
    }))
    return () => {
      removeEventListener('resize', size)
      el.style.height = ''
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
            <div>
              <p className="loc-count"><span ref={count}>50,000</span></p>
              <h3>lines of React, down from 200,000</h3>
              <p>
                I helped modernise an enterprise app used by about a million people across 2,000 US stores.
                Lazy loading, code splitting and Jest tests made it faster and kept it standing.
              </p>
              <p className="when">Software Engineer, Avasoft, 2023 to 2025</p>
            </div>
            <div className="loc-lines" aria-hidden="true">
              {Array.from({ length: 48 }, (_, i) => <i key={i} style={{ width: `${30 + ((i * 37) % 70)}%`, marginLeft: `${((i * 13) % 4) * 6}%` }} />)}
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
              <h3>Led five frontend engineers on a live rail and shipping platform</h3>
              <p>
                More than 100,000 people use it. I owned the React and TypeScript architecture and the code reviews.
                Real-time updates over WebSockets made operations 25% more efficient.
              </p>
              <p className="when">Senior Software Engineer, Zeb, 2025 to 2026</p>
            </div>
            <div className="rail" aria-hidden="true">
              <div className="train">{[...cargo, ...cargo].map((c, i) => <i key={i} style={{ background: c }} />)}</div>
            </div>
          </div>

          <div className="panel solo">
            <h3>Now I run the whole team: scope, price, build, deploy</h3>
            <p>
              I work directly with business owners, as innestolabs. The latest design is a web app with four roles
              for a retailer with several shops.
            </p>
            <p className="when">Freelance Full Stack Engineer, March 2026 to now</p>
            <p className="study">
              MCA, PSG College of Arts &amp; Science, 2021 to 2023.<br />
              BCA, St. Joseph College of Arts &amp; Science, 2018 to 2021.
            </p>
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
