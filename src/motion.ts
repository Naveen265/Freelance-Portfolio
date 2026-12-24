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

/** The running Lenis, for sections that need to pause scrolling or jump. */
export const scroller: { lenis?: Lenis } = {}

export function startSmoothScroll() {
  if (calm) return () => {}
  const lenis = new Lenis({ lerp: 0.11, anchors: true })
  scroller.lenis = lenis
  if (!document.documentElement.classList.contains('is-ready')) lenis.stop()
  lenis.on('scroll', ScrollTrigger.update)
  const tick = (time: number) => lenis.raf(time * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(tick)
    lenis.destroy()
    scroller.lenis = undefined
  }
}

/** Hides elements now and lifts them in at `at`. Timeline .from() staggers leave later items visible until played. */
export function rise(tl: gsap.core.Timeline, targets: Element[] | NodeListOf<Element>, at: number, each = 0.04) {
  gsap.set(targets, { y: 60, autoAlpha: 0 })
  return tl.to(targets, { y: 0, autoAlpha: 1, stagger: each, duration: 0.14, ease: 'power2.out' }, at)
}

/**
 * Lets the Tab key reach controls that scrolling hasn't revealed yet. The block stays focusable while
 * faded out, takes clicks only between `from` and `to`, and focusing it scrolls its scene to `at(target)`.
 */
export function reach(tl: gsap.core.Timeline, block: HTMLElement, from: number, to: number, at: (target: Element) => number) {
  gsap.set(block, { pointerEvents: 'none' })
  tl.set(block, { pointerEvents: 'auto' }, from)
  if (to < 1) tl.set(block, { pointerEvents: 'none' }, to)
  const go = (e: FocusEvent) => {
    const target = e.target as Element
    const st = tl.scrollTrigger
    if (!st || !target.matches(':focus-visible')) return
    // After the browser's own scroll to the focused element.
    requestAnimationFrame(() => scroller.lenis?.scrollTo(st.start + (st.end - st.start) * at(target), { immediate: true }))
  }
  block.addEventListener('focusin', go)
  return () => block.removeEventListener('focusin', go)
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
