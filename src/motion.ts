import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import Lenis from 'lenis'
import { useEffect, useRef } from 'react'

gsap.registerPlugin(ScrollTrigger, SplitText)
ScrollTrigger.config({ ignoreMobileResize: true })

export { gsap, ScrollTrigger, SplitText }

export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
export const fontsReady = Promise.race([
  Promise.all([
    document.fonts.load('800 100px "Anybody Variable"'),
    document.fonts.load('400 18px "Geist Variable"'),
  ]),
  new Promise(resolve => setTimeout(resolve, 3000)),
])

export function startSmoothScroll() {
  if (calm) return () => {}
  const lenis = new Lenis({ lerp: 0.11, anchors: true })
  lenis.on('scroll', ScrollTrigger.update)
  const tick = (time: number) => lenis.raf(time * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(tick)
    lenis.destroy()
  }
}

/** Hides elements now and lifts them in at `at`. Timeline .from() staggers leave later items visible until played. */
export function rise(tl: gsap.core.Timeline, targets: Element[] | NodeListOf<Element>, at: number, each = 0.04) {
  gsap.set(targets, { y: 60, autoAlpha: 0 })
  return tl.to(targets, { y: 0, autoAlpha: 1, stagger: each, duration: 0.14, ease: 'power2.out' }, at)
}

// Scenes set their own heights once fonts arrive, which can be after ScrollTrigger first measured the page.
let remeasure = 0
function remeasureSoon() {
  clearTimeout(remeasure)
  remeasure = window.setTimeout(() => {
    ScrollTrigger.sort()
    ScrollTrigger.refresh()
  }, 60)
}

type Setup = (root: HTMLElement, wide: boolean) => void | (() => void)

/** Runs a section's scroll choreography once fonts are measured, and again when the layout flips. */
export function useScene<T extends HTMLElement>(setup: Setup) {
  const ref = useRef<T>(null)
  useEffect(() => {
    if (calm) return
    let live = true
    const mm = gsap.matchMedia()
    fontsReady.then(() => {
      if (!live || !ref.current) return
      const root = ref.current
      mm.add({ wide: '(min-width: 861px)', narrow: '(max-width: 860px)' }, ctx =>
        setup(root, Boolean(ctx.conditions?.wide)), root)
      remeasureSoon()
    })
    return () => {
      live = false
      mm.revert()
    }
  }, [])
  return ref
}
