import { useEffect, useRef, useState } from 'react'
import { Mark } from '../brand'
import { boot, jobs } from '../boot'
import { calm, gsap, scroller } from '../motion'
import { run, view } from '../gl/view'

const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

export default function Loader() {
  const root = useRef<HTMLDivElement>(null)
  const [lit, setLit] = useState(0)
  const [phase, setPhase] = useState<'loading' | 'armed' | 'go' | 'gone'>(calm ? 'gone' : 'loading')

  useEffect(() => {
    if (calm) return
    let live = true
    let armed = false
    let out = 0
    const press = (e: Event) => {
      if (e instanceof KeyboardEvent && e.repeat) return
      if (out && !run.reaction && !run.jumped) {
        const ms = e.timeStamp - out
        if (ms > 0 && ms < 1500) {
          run.reaction = ms
          dispatchEvent(new Event('reaction'))
        }
      } else if (armed && !out) {
        run.jumped = true
        dispatchEvent(new Event('reaction'))
      }
    }
    addEventListener('keydown', press)
    addEventListener('pointerdown', press)

    const sequence = async () => {
      // One light per finished job, never faster than the eye can count them.
      for (let i = 0; i < jobs.length; i++) {
        await Promise.all([
          wait(i ? 260 : 350),
          new Promise<void>(ok => {
            const all = () => jobs.slice(0, i + 1).every(j => boot.has(j.id))
            if (all()) return ok()
            const stop = boot.listen(() => { if (all()) { stop(); ok() } })
          }),
        ])
        if (!live) return
        setLit(i + 1)
      }
      armed = true
      setPhase('armed')
      await wait(1000 + Math.random() * 900)
      if (!live) return
      setPhase('go')
      requestAnimationFrame(() => {
        out = performance.now()
        run.start = out
        launch()
      })
    }

    const launch = () => {
      const html = document.documentElement
      html.classList.add('launching')
      scrollTo(0, 0)
      dispatchEvent(new Event('lights-out'))
      const aspect = innerWidth / innerHeight
      const reach = aspect + 3.4 * Math.min(0.46, aspect * 0.3)
      gsap.to(view, {
        launch: 1, duration: 1.25, ease: 'power1.in', delay: 0.1,
        onUpdate: () => {
          const x = ((-reach + view.launch * reach * 2) / aspect * 0.5 + 0.5) * 100
          const lag = 60 / aspect
          root.current?.style.setProperty('clip-path',
            `polygon(${x - lag}% 0, 100% 0, 100% 100%, ${x - lag * 0.45}% 100%, ${x}% 72%)`)
        },
        onComplete: () => {
          html.classList.remove('launching')
          scroller.lenis?.start()
          if (location.hash.length > 1 && document.querySelector(location.hash)) scroller.lenis?.scrollTo(location.hash, { immediate: true })
          setPhase('gone')
        },
      })
    }
    sequence()
    return () => {
      live = false
      removeEventListener('keydown', press)
      removeEventListener('pointerdown', press)
    }
  }, [])

  if (phase === 'gone') return null
  const current = jobs[Math.min(lit, jobs.length - 1)].label
  return (
    <div className="loader" data-phase={phase} ref={root}>
      <div className="gantry" aria-hidden="true">
        {jobs.map((job, i) => (
          <span key={job.id} data-lit={phase !== 'go' && i < lit}><i /><i /></span>
        ))}
      </div>
      <Mark />
      <p role="status">
        <span className="sr-only">Loading. </span>
        {phase === 'loading' ? <code>{current}</code> : 'Tap the moment the lights go out'}
      </p>
    </div>
  )
}
