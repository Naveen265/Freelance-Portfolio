import { gsap, rise, SplitText, useScene } from '../motion'
import { view } from '../gl/view'
import { GraftMark } from '../brand'

export default function Studio() {
  const root = useScene<HTMLElement>(el => {
    const split = new SplitText(el.querySelector('h2'), { type: 'lines', mask: 'lines' })
    gsap.set(split.lines, { yPercent: 110 })
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom bottom', scrub: 0.6 },
    })
      .to(view, { toPaper: 1, duration: 0.24, ease: 'power2.in' }, 0.08)
      .to(view, { toGraft: 1, duration: 0.42, ease: 'power1.inOut' }, 0.06)
      .to(view, { graftTurn: 1, duration: 0.6 }, 0.25)
      .to(view, { dock: 0, duration: 0.24, ease: 'power3.in' }, 0.42)
      .to(split.lines, { yPercent: 0, stagger: 0.04, duration: 0.16, ease: 'power3.out' }, 0.36)
      .to(view, { burst: 1, duration: 0.14, ease: 'power2.in' }, 0.9)
    rise(tl, el.querySelectorAll('.studio-body > *'), 0.5)
    return () => split.revert()
  })
  return (
    <section className="studio scene" id="studio" data-tone="light" ref={root}>
      <div className="scene-stage">
        <div className="studio-copy">
          <h2>In 2026 I founded innestolabs, a startup studio.</h2>
          <div className="studio-body">
            <p>
              Innesto is Italian for a graft: a new shoot joined to a tree until the two grow as one.
              The dot in the logo is a business. The rest is shaped to fit around it.
            </p>
            <p>
              We build websites, web and mobile apps, and our own products. I scope the work, write the code
              and answer the phone, so clients deal with the person building their software.
            </p>
            <a className="button button-studio" href="https://innestolabs.com/" target="_blank" rel="noopener">
              <GraftMark /> Visit innestolabs.com
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
