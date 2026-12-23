import { gsap, SplitText, useScene } from '../motion'
import { view } from '../gl/view'

export default function Statement() {
  const root = useScene<HTMLElement>(el => {
    const split = new SplitText(el.querySelector('p'), { type: 'words' })
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
    })
      .fromTo(split.words, { opacity: 0.14 }, { opacity: 1, stagger: 0.06, duration: 0.12 }, 0.05)
      .to(view, { nkTurn: 1, duration: 1.2 }, 0)
    return () => split.revert()
  })
  return (
    <section className="statement scene" data-tone="dark" ref={root}>
      <div className="scene-stage">
        <p>I build the part people touch, and the part they never see.</p>
      </div>
    </section>
  )
}
