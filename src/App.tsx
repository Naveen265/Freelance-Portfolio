import { useEffect, useRef } from 'react'
import { calm, gsap, ScrollTrigger, startSmoothScroll } from './motion'
import { view } from './gl/view'
import Nav from './sections/Nav'
import Hero from './sections/Hero'
import Statement from './sections/Statement'
import Studio from './sections/Studio'
import Empire from './sections/Empire'
import SiteLedger from './sections/SiteLedger'
import Zetory from './sections/Zetory'
import Career from './sections/Career'
import Contact from './sections/Contact'

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const world = useRef<HTMLDivElement>(null)

  useEffect(startSmoothScroll, [])

  useEffect(() => {
    const root = document.documentElement
    if (calm) {
      root.classList.add('no-stage', 'is-ready')
      return
    }
    let live = true
    let dispose = () => {}
    const photo = new Image()
    photo.src = '/portrait.webp'
    Promise.all([import('./gl/stage'), photo.decode()])
      .then(([{ createStage }]) => {
        if (live) dispose = createStage(canvas.current!, photo)
      })
      .catch(() => root.classList.add('no-stage'))
      .finally(() => dispatchEvent(new Event('stage-ready')))

    const covered = ScrollTrigger.create({
      trigger: '.opaque', start: 'top top', end: 'bottom bottom',
      onToggle: self => { view.active = !self.isActive },
    })
    return () => {
      live = false
      covered.kill()
      dispose()
    }
  }, [])

  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh()
    addEventListener('load', refresh)
    return () => removeEventListener('load', refresh)
  }, [])

  useEffect(() => {
    if (calm) return
    const [black, paper] = [...world.current!.children] as HTMLElement[]
    let last = ''
    const paint = () => {
      const state = [view.toBlack, view.toPaper, view.toNight].map(n => n.toFixed(4)).join()
      if (state === last) return
      last = state
      black.style.clipPath = `inset(${(1 - view.toBlack) * 100}% 0 0 0)`
      paper.style.clipPath = `circle(${view.toNight > 0.5 ? 0 : view.toPaper * 125}vmax at ${innerWidth > 860 ? '10vw 24vh' : '30vw 16vh'})`
    }
    gsap.ticker.add(paint)
    return () => gsap.ticker.remove(paint)
  }, [])

  return (
    <>
      <div className="world" ref={world} aria-hidden="true"><i /><i /></div>
      <canvas className="stage" ref={canvas} aria-hidden="true" />
      <Nav />
      <main>
        <Hero />
        <Statement />
        <Studio />
        <div className="opaque">
          <Empire />
          <SiteLedger />
          <Zetory />
          <Career />
        </div>
        <Contact />
      </main>
    </>
  )
}
