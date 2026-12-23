import { useRef } from 'react'
import { gsap, SplitText, useScene } from '../motion'

const cargo = ['#FF4D2E', '#0A0A0B', '#0A0A0B', '#BDBDB6', '#0A0A0B', '#FF4D2E', '#0A0A0B', '#BDBDB6', '#0A0A0B']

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
            <h2>Before the studio, three years inside very large software.</h2>
          </div>

          <div className="panel loc">
            <div>
              <p className="loc-count"><span ref={count}>50,000</span></p>
              <h3>lines of React, refactored down from 200,000</h3>
              <p>
                At AVASOFT I worked on RACPAD, the Rent-A-Center system used by close to a million people
                across 2,000 stores in the USA.
              </p>
              <p className="when">AVASOFT, software engineer, 2023 to 2025</p>
            </div>
            <div className="loc-lines" aria-hidden="true">
              {Array.from({ length: 48 }, (_, i) => <i key={i} style={{ width: `${30 + ((i * 37) % 70)}%`, marginLeft: `${((i * 13) % 4) * 6}%` }} />)}
            </div>
          </div>

          <div className="panel pulse">
            <h3>40% fewer export errors</h3>
            <p>
              Pulse checks code quality and pipeline health across projects. I built its PDF export, which prints
              dashboards, charts and tables exactly as they look on screen.
            </p>
            <p>I also worked on Hive, an employee assessment tool, in React, Node.js and AWS Lambda.</p>
            <p className="when">AVASOFT, 2023 to 2025</p>
          </div>

          <div className="panel freight">
            <div>
              <h3>Led five frontend engineers on a live rail and shipping platform</h3>
              <p>
                Lynxis serves 100,000 to 200,000 people in the USA. I owned the frontend architecture and built its
                live dashboards on WebSockets, which made operations 25% more efficient.
              </p>
              <p className="when">Zeb, senior software engineer, 2025 to 2026</p>
            </div>
            <div className="rail" aria-hidden="true">
              <div className="train">{[...cargo, ...cargo].map((c, i) => <i key={i} style={{ background: c }} />)}</div>
            </div>
          </div>

          <div className="panel tools">
            <h3>What I reach for</h3>
            <ul>
              {['React', 'TypeScript', 'Node.js', 'Express', 'Next.js', 'PostgreSQL', 'MongoDB', 'AWS', 'WebSockets', 'Three.js', 'Jest'].map(t => <li key={t}>{t}</li>)}
            </ul>
            <p>MCA, PSG College of Arts &amp; Science, Coimbatore.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
