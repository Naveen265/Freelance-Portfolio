import { gsap, rise, useScene } from '../motion'

const scraps = [
  { kind: 'voice', title: 'A voice note', text: '“Cement 40 bags vandhurichu”', x: -35, y: -24, r: -9 },
  { kind: 'ruled', title: 'The site notebook', text: '18 present, Murugan half day', x: -5, y: -29, r: 5 },
  { kind: 'sheet', title: 'labour_final_v3.xlsx', text: 'On one laptop', x: 32, y: -25, r: 10 },
  { kind: 'call', title: 'Three phone calls', text: 'To find one number', x: -38, y: 27, r: 7 },
  { kind: 'bill', title: 'A bill in a folder', text: 'Sand, 2 units', x: -2, y: 35, r: -6 },
  { kind: 'photo', title: 'Photos in a gallery', text: 'IMG_4471 to IMG_4502', x: 36, y: 28, r: -11 },
]

export default function SiteLedger() {
  const root = useScene<HTMLElement>((el, wide) => {
    const papers = gsap.utils.toArray<HTMLElement>('.scrap', el)
    const spread = wide ? 1 : 0.86
    const phone = el.querySelector<HTMLElement>('.ledger-phone')!
    const target = (axis: 'x' | 'y') => () => {
      const stage = el.querySelector('.scene-stage')!.getBoundingClientRect()
      const box = el.querySelector('.work-visual')!.getBoundingClientRect()
      return axis === 'x'
        ? box.left + box.width * (wide ? 0.76 : 0.5) - stage.left - stage.width / 2
        : box.top + box.height / 2 - stage.top - stage.height / 2
    }
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
    })
    papers.forEach((paper, i) => {
      const s = scraps[i]
      gsap.set(paper, { xPercent: -50, yPercent: -50 })
      tl.fromTo(paper,
        { x: () => (s.x * innerWidth * spread) / 100, y: () => (s.y * innerHeight) / 100, z: (i % 3) * 70, rotation: s.r },
        { y: () => ((s.y * 0.86) * innerHeight) / 100, rotation: s.r * 0.4, duration: 0.3 }, 0)
      tl.to(paper, { x: target('x'), y: target('y'), z: 0, rotation: s.r * -3, scale: 0.16, duration: 0.24, ease: 'power3.in' }, 0.3 + i * 0.025)
      tl.to(paper, { autoAlpha: 0, duration: 0.02 }, 0.53 + i * 0.025)
    })
    tl.to('.ledger-lead', { autoAlpha: 0, scale: 0.92, duration: 0.12 }, 0.32)
      .fromTo(phone, { yPercent: 140, rotationY: -35, rotationX: 18 }, { yPercent: 0, rotationY: 0, rotationX: 0, duration: 0.26, ease: 'power3.out' }, 0.34)
      .fromTo('.ledger-dash', { xPercent: 45, autoAlpha: 0, rotationY: 32 }, { xPercent: 0, autoAlpha: 1, rotationY: 0, duration: 0.24, ease: 'power3.out' }, 0.68)
      .to({}, { duration: 0.08 })
    rise(tl, el.querySelectorAll('.rise'), 0.6, 0.035)
  })

  return (
    <section className="ledger scene" data-tone="light" ref={root}>
      <div className="scene-stage work-grid">
        <p className="ledger-lead" aria-hidden="true">One day on site lives in six places.</p>
        <div className="scraps" aria-hidden="true">
          {scraps.map(s => (
            <div key={s.kind} className={`scrap scrap-${s.kind}`}><strong>{s.title}</strong>{s.text}</div>
          ))}
        </div>
        <div className="work-copy">
          <h2 className="rise">SiteLedger logs the day in one minute.</h2>
          <p className="rise">
            Our own product for small Indian builders. The site engineer sends one report from a phone, in English,
            Tamil or Hindi, and the office sees progress and spend that evening.
          </p>
          <p className="work-stack rise">React, Node.js, TypeScript, AWS. In development, releasing January 2027.</p>
          <div className="work-links rise">
            <a className="button" href="https://siteledgerdoc.innestolabs.com/" target="_blank" rel="noopener">See the product</a>
            <a className="text-link" href="https://innestolabs.com/work#siteledger" target="_blank" rel="noopener">Join the waitlist</a>
          </div>
        </div>
        <div className="work-visual">
          <img className="ledger-dash" src="/work/siteledger-dashboard.webp" width="1222" height="700" loading="lazy"
            alt="SiteLedger office dashboard showing progress, attendance and spend for four sites" />
          <img className="ledger-phone" src="/work/siteledger-report.webp" width="756" height="1130" loading="lazy"
            alt="SiteLedger phone app with a daily report ready to submit" />
        </div>
      </div>
    </section>
  )
}
