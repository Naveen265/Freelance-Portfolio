import { useEffect, useRef, useState } from 'react'
import { drive } from '../gl/drive'
import { lapTime, view } from '../gl/view'
import { gsap, scroller } from '../motion'
import { lapDone, lightOn, lightsOut, setSound, sound, startSound, stopSound, tuneSound } from '../sound'

const keymap: Record<string, keyof typeof drive.keys> = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', Space: 'brake',
}

/** Leaves the way the browser's own Back button would, so both do the same thing. */
const inGame = () => Boolean(history.state?.drive)

/** Free driving on the logo circuit, over the page. */
export default function Drive() {
  const [on, setOn] = useState(false)
  const [loud, setLoud] = useState(sound.on)
  const root = useRef<HTMLDivElement>(null)
  const touch = matchMedia('(pointer: coarse)').matches

  useEffect(() => {
    const open = () => setOn(true)
    addEventListener('drive', open)
    return () => removeEventListener('drive', open)
  }, [])

  const leave = () => (inGame() ? history.back() : setOn(false))

  useEffect(() => {
    if (!on) return
    if (!inGame()) history.pushState({ drive: true }, '')
    const popped = () => { if (!inGame()) setOn(false) }
    addEventListener('popstate', popped)
    const back = document.activeElement as HTMLElement | null
    const el = root.current!
    const html = document.documentElement
    const main = document.querySelector('main')!
    const nav = document.querySelector<HTMLElement>('.nav')!
    html.classList.add('driving')
    main.inert = nav.inert = true
    scroller.lenis?.stop()
    drive.touch = touch
    drive.countdown = 1
    view.driving = true
    el.focus()
    startSound()

    drive.lights = 0
    const timers = [1, 2, 3, 4, 5].map(n => window.setTimeout(() => { drive.lights = n; lightOn() }, 300 + n * 420))
    timers.push(window.setTimeout(() => { drive.lights = drive.countdown = 0; lightsOut() }, 3100 + Math.random() * 700))

    const press = (down: boolean) => (e: KeyboardEvent) => {
      if (e.code === 'Escape') return leave()
      if (e.code === 'KeyM' && down && !e.repeat) return setLoud(l => !l)
      const key = keymap[e.code]
      if (!key || (e.target instanceof HTMLButtonElement && e.code === 'Space')) return
      e.preventDefault()
      drive.keys[key] = down
    }
    const down = press(true)
    const up = press(false)
    const release = () => { for (const k in drive.keys) drive.keys[k as keyof typeof drive.keys] = false }
    addEventListener('keydown', down)
    addEventListener('keyup', up)
    addEventListener('blur', release)
    const chime = (e: Event) => lapDone((e as CustomEvent<boolean>).detail)
    addEventListener('lap', chime)

    const $ = (s: string) => el.querySelector(s)!
    const [now, last, best, kmh, call] = ['.drive-now', '.drive-last', '.drive-best', '.drive-kmh', '.drive-call'].map($)
    const tick = () => {
      tuneSound()
      now.textContent = drive.lapStart ? lapTime(performance.now() - drive.lapStart) : '0:00.000'
      last.textContent = drive.last ? lapTime(drive.last) : 'None'
      best.textContent = drive.best ? lapTime(drive.best) : 'None'
      kmh.textContent = String(Math.round(Math.abs(drive.speed) * 3.6))
      call.textContent = drive.wrongWay ? 'Wrong way' : drive.off ? 'Off track' : ''
    }
    gsap.ticker.add(tick)
    return () => {
      timers.forEach(clearTimeout)
      removeEventListener('popstate', popped)
      gsap.ticker.remove(tick)
      removeEventListener('keydown', down)
      removeEventListener('keyup', up)
      removeEventListener('blur', release)
      removeEventListener('lap', chime)
      stopSound()
      release()
      view.driving = false
      html.classList.remove('driving')
      main.inert = nav.inert = false
      scroller.lenis?.start()
      back?.focus({ preventScroll: true })
    }
  }, [on, touch])

  useEffect(() => setSound(loud), [loud])

  if (!on) return null
  const hold = (key: keyof typeof drive.keys) => ({
    onPointerDown: (e: React.PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); drive.keys[key] = true },
    onPointerUp: () => { drive.keys[key] = false },
    onPointerCancel: () => { drive.keys[key] = false },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  })
  return (
    <div className="drive" role="dialog" aria-modal="true" aria-label="Drive the circuit" tabIndex={-1} ref={root}>
      <button className="button drive-back" type="button" onClick={leave}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11.5 5.5 5 12l6.5 6.5" /></svg>
        {touch ? 'Back' : <>Back to the site <kbd>Esc</kbd></>}
      </button>
      <dl className="drive-times">
        <div><dt>This lap</dt><dd className="drive-now">0:00.000</dd></div>
        <div><dt>Last</dt><dd className="drive-last" /></div>
        <div><dt>Best</dt><dd className="drive-best" /></div>
      </dl>
      <button className="button button-paper drive-sound" type="button" aria-pressed={loud} onClick={() => setLoud(!loud)}>{loud ? 'Sound on' : 'Sound off'}</button>
      <p className="drive-call" role="status" />
      <p className="drive-speed" aria-hidden="true"><span className="drive-kmh">0</span> km/h</p>
      {touch ? (
        <div className="drive-pads">
          <button type="button" {...hold('left')}>Left</button>
          <button type="button" {...hold('brake')}>Brake</button>
          <button type="button" {...hold('right')}>Right</button>
        </div>
      ) : (
        <p className="drive-help">Arrow keys or WASD. Brake for the hairpins. M turns the sound {loud ? 'off' : 'on'}.</p>
      )}
    </div>
  )
}
