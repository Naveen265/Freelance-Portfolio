import { useRef } from 'react'
import { gsap, reach, SplitText, useScene } from '../motion'
import { stops } from '../gl/lap'
import { view } from '../gl/view'

const clock = (s: number) =>
  `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(Math.floor(s) % 60).padStart(2, '0')}`

/** When the car reaches each screen, and when it pulls away again. */
const arrive = [0.17, 0.4, 0.63]
const HOLD = 0.14

export default function Work() {
  const digits = useRef<HTMLSpanElement>(null)
  const root = useScene<HTMLElement>(el => {
    const time = { s: 10800 }
    const show = () => { digits.current!.textContent = clock(time.s) }
    show()
    const cards = gsap.utils.toArray<HTMLElement>('.stop', el)
    const title = new SplitText(el.querySelector('.work-title h2'), { type: 'words' })
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top 70%', end: 'bottom bottom', scrub: 0.6 },
    })
      .to(view, { toNight: 1, duration: 0.035, ease: 'power2.in' }, 0)
      .to(view, { race: 1, duration: 0.03 }, 0.03)
      .fromTo('.scene-stage', { '--shade': 0 }, { '--shade': 1, duration: 0.02 }, 0.055)
      .from(title.words, { yPercent: 60, autoAlpha: 0, stagger: 0.006, duration: 0.02, ease: 'power2.out' }, 0.045)
      .to('.work-title', { autoAlpha: 0, scale: 1.5, duration: 0.03, ease: 'power2.in' }, 0.09)
      .to(time, { s: 299, duration: 0.09, ease: 'power2.inOut', onUpdate: show }, arrive[0] - 0.02)

    stops.forEach((stop, i) => {
      const at = arrive[i]
      const from = i ? arrive[i - 1] + HOLD : 0.07
      tl.to(view, { lap: stop - 0.004, duration: at - from, ease: i ? 'power1.inOut' : 'power2.inOut' }, from)
        .to(view, { lap: stop + 0.004, duration: HOLD }, at)
        .to(view, { focus: 1, duration: 0.045, ease: 'power2.inOut' }, at - 0.04)
        .to(view, { focus: 0, duration: 0.04, ease: 'power2.inOut' }, at + HOLD - 0.01)
        // The track only goes dark behind words, never between two projects.
        .to('.scrim', { autoAlpha: 1, duration: 0.025 }, at - 0.03)
        .to('.scrim', { autoAlpha: 0, duration: 0.025 }, at + HOLD - 0.02)
        .fromTo(cards[i].children, { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 0.025, stagger: 0.005, ease: 'power2.out' }, at - 0.018)
        .to(cards[i], { opacity: 0, x: -80, duration: 0.02, ease: 'power2.in' }, at + HOLD - 0.022)
    })
    const off = arrive[2] + HOLD
    tl.to(view, { lap: 0.92, duration: 0.14, ease: 'power1.in' }, off)
      .to(view, { rise: 1, duration: 0.12, ease: 'power1.inOut' }, off + 0.02)
      .fromTo('.work-end > *', { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.025, stagger: 0.008, ease: 'power2.out' }, off + 0.12)
      .to('.scene-stage', { '--shade': 0, duration: 0.02 }, 0.98)
    const undo = arrive.map((at, i) => reach(tl, cards[i], at, at + HOLD - 0.015, () => at + HOLD * 0.45))
    undo.push(reach(tl, el.querySelector<HTMLElement>('.work-end')!, off + 0.13, 1, () => 1))
    return () => {
      undo.forEach(u => u())
      title.revert()
      digits.current!.textContent = clock(299)
    }
  })

  return (
    <section className="work scene" id="work" data-tone="dark" ref={root}>
      <div className="scene-stage">
        <div className="scrim" aria-hidden="true" />
        <div className="work-title"><h2>Three projects. One lap.</h2></div>

        <article className="stop">
          <p className="stop-time"><span ref={digits}>0:04:59</span> <small>to quote a building job. It used to take 3 hours.</small></p>
          <h3>Empire Constructions</h3>
          <p>
            A live website for a construction firm, with a multi-step cost estimator that gives an instant quote
            and captures the lead. I scoped, priced, built and deployed it with the owner.
          </p>
          <img className="work-shot" src="/work/empire.webp" width="1800" height="1125" loading="lazy" alt="Empire Constructions homepage with its building cost calculator" />
          <div className="work-links">
            <a className="button" href="https://empireconstructions.in/" target="_blank" rel="noopener">Open the live site</a>
            <a className="text-link" href="https://innestolabs.com/work/construction-cost-estimator" target="_blank" rel="noopener">Read the case study</a>
          </div>
        </article>

        <article className="stop">
          <h3>SiteLedger</h3>
          <p>
            Our own product. A construction site keeps attendance, payroll, inventory and equipment in one app
            instead of six notebooks, and the office sees it the same evening.
          </p>
          <p className="work-stack">React, Node.js, TypeScript, PostgreSQL. In development.</p>
          <img className="work-shot" src="/work/siteledger-dashboard.webp" width="1222" height="700" loading="lazy" alt="SiteLedger office dashboard showing progress, attendance and spend for four sites" />
          <div className="work-links">
            <a className="button" href="https://siteledgerdoc.innestolabs.com/" target="_blank" rel="noopener">See the product</a>
            <a className="text-link" href="https://innestolabs.com/work#siteledger" target="_blank" rel="noopener">Join the waitlist</a>
          </div>
        </article>

        <article className="stop">
          <h3>Zetory</h3>
          <p>
            Five businesses and 37 pages pulled into one site that scores 100 for accessibility on Lighthouse.
            It isn’t public yet, so the screen shows a drawing: one tile for every page.
          </p>
          <p className="work-stack">Next.js, TypeScript, Tailwind CSS. In progress.</p>
          <div className="work-links">
            <a className="button" href="https://innestolabs.com/work/zetory-website" target="_blank" rel="noopener">See where it stands</a>
          </div>
        </article>

        <div className="work-end">
          <h2>You just drove my logo.</h2>
          <p>Every corner of it. Want to see how fast you can do it without me?</p>
          <button className="button" type="button" onClick={() => dispatchEvent(new Event('drive'))}>Take the wheel</button>
        </div>
      </div>
    </section>
  )
}
