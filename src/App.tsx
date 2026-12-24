import { useEffect, useRef } from 'react'
import { boot } from './boot'
import { calm, fontsReady, gsap, ScrollTrigger, startSmoothScroll } from './motion'
import { run, view } from './gl/view'
import Loader from './sections/Loader'
import Drive from './sections/Drive'
import Nav from './sections/Nav'
import Nioh from './sections/Nioh'
import Hero from './sections/Hero'
import Machine from './sections/Machine'
import Studio from './sections/Studio'
import Work from './sections/Work'
import Career from './sections/Career'
import Finish from './sections/Finish'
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
    const load = (src: string) => Object.assign(new Image(), { src })
    const portrait = { photo: load('/me.webp'), normal: load('/me-normal.webp'), eyes: load('/me-eyes.png'), depth: load('/me-depth.png') }
    fontsReady.then(() => boot.done('fonts'))
    const decoded = Promise.all(Object.values(portrait).map(image => image.decode())).finally(() => boot.done('portrait'))
    const engine = import('./gl/stage').finally(() => boot.done('three'))
    Promise.all([engine, decoded])
      .then(async ([{ createStage }]) => {
        if (!live) return
        const stop = await createStage(canvas.current!, portrait, job => boot.done(job))
        if (live) dispose = stop
        else stop()
      })
      .catch(error => {
        console.error(error)
        root.classList.add('no-stage')
        boot.done('car', 'circuit')
      })

    const covered = ScrollTrigger.create({
      trigger: '.opaque', start: 'top top', end: 'bottom bottom',
      onToggle: self => { view.covered = self.isActive },
    })
    const sectors = ['#work', '#career'].map((trigger, i) => ScrollTrigger.create({
      trigger, start: 'top top', onEnter: () => { run.sectors[i] ||= performance.now() },
    }))
    return () => {
      live = false
      covered.kill()
      sectors.forEach(t => t.kill())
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
      paper.style.clipPath = `circle(${view.toPaper * (1 - view.toNight) * 125}vmax at ${innerWidth > 860 ? '10vw 24vh' : '30vw 16vh'})`
    }
    gsap.ticker.add(paint)
    return () => gsap.ticker.remove(paint)
  }, [])

  return (
    <>
      <Loader />
      <div className="world" ref={world} aria-hidden="true"><i /><i /></div>
      <canvas className="stage" ref={canvas} aria-hidden="true" />
      <Nav />
      <main>
        <Hero />
        <Machine />
        <Studio />
        <Work />
        <div className="opaque"><Career /></div>
        <Finish />
        <Contact />
      </main>
      <Nioh />
      <Drive />
    </>
  )
}
