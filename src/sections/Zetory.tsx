import { gsap, rise, useScene } from '../motion'

const rows = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8], [6, 7, 8], [5, 6, 7], [3, 4, 5, 6],
  [2, 3, 4], [1, 2, 3], [0, 1, 2], [0, 1, 2, 3, 4, 5, 6, 7, 8],
]
const pages = rows.flatMap((cols, r) => cols.map(c => ({ r, c })))

export default function Zetory() {
  const root = useScene<HTMLElement>(el => {
    const tiles = gsap.utils.toArray<HTMLElement>('.page', el)
    const rand = gsap.utils.random
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top 60%', end: 'bottom bottom', scrub: 0.6 },
    })
      .from(tiles, {
        x: () => rand(-innerWidth * 0.8, innerWidth * 0.35), y: () => rand(-innerHeight * 0.7, innerHeight * 0.7),
        z: () => rand(-1400, 620), rotationX: () => rand(-160, 160), rotationY: () => rand(-160, 160),
        duration: 0.62, stagger: { amount: 0.2, from: 'random' }, ease: 'power3.inOut',
      }, 0)
      .fromTo('.zetory-z', { rotationY: -34, rotationX: 14 }, { rotationY: 12, rotationX: -4, duration: 1 }, 0)
    rise(tl, el.querySelectorAll('.rise'), 0.56)
  })

  return (
    <section className="zetory scene" data-tone="orange" ref={root}>
      <div className="scene-stage work-grid">
        <div className="work-copy">
          <h2 className="rise">Zetory: 37 pages, five businesses, one site.</h2>
          <p className="rise">
            A redesign for a Chennai company that sells staffing, product development, training, career consulting
            and global capability centres. Visitors reach the one they came for quickly.
          </p>
          <p className="rise">
            The build scores 100 for accessibility and 96 to 99 for performance on Lighthouse. It isn’t public
            yet, so these pages are drawn rather than shown.
          </p>
          <p className="work-stack rise">Next.js, TypeScript, Tailwind CSS. In progress.</p>
          <div className="work-links rise">
            <a className="button" href="https://innestolabs.com/work/zetory-website" target="_blank" rel="noopener">See where it stands</a>
          </div>
        </div>
        <div className="work-visual">
          <div className="zetory-z" aria-hidden="true">
            {pages.map((p, i) => (
              <div key={i} className={`page page-${i % 4}`}
                style={{ gridRow: p.r + 1, gridColumn: p.c + 1 }}>
                <span /><span /><span />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
