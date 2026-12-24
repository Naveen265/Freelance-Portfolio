/**
 * The sound of the drive, made live from oscillators and noise, so there are no audio files to load.
 * Browsers only allow it after a click, and "Take the wheel" is one.
 */
import { drive } from './gl/drive'

const KEY = 'nk-sound'
/** Speed in m/s at which each gear runs out. */
const GEARS = [13, 25, 37, 49, 61, 73, 84, 98]

export const sound = {
  on: (() => { try { return localStorage.getItem(KEY) !== 'off' } catch { return true } })(),
}

type Rig = ReturnType<typeof build>
let rig: Rig | undefined
let resting = 0

function build() {
  const ctx = new AudioContext()
  const out = ctx.createGain()
  out.gain.value = 0
  const squash = ctx.createDynamicsCompressor()
  squash.threshold.value = -16
  out.connect(squash).connect(ctx.destination)

  const hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const samples = hiss.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  /** Noise through a filter: wind, tyres and gravel are all this with different numbers. */
  const noise = (type: BiquadFilterType, frequency: number, q: number) => {
    const source = ctx.createBufferSource()
    source.buffer = hiss
    source.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = frequency
    filter.Q.value = q
    const gain = ctx.createGain()
    gain.gain.value = 0
    source.connect(filter).connect(gain).connect(out)
    source.start(0, Math.random())
    return { gain: gain.gain, frequency: filter.frequency }
  }

  // Engine: three layers of the firing note, roughed up, then opened by the throttle.
  const drivePipe = ctx.createWaveShaper()
  drivePipe.curve = Float32Array.from({ length: 512 }, (_, i) => Math.tanh(((i / 255.5) - 1) * 2.6))
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.Q.value = 1.1
  const engine = ctx.createGain()
  engine.gain.value = 0
  drivePipe.connect(tone).connect(engine).connect(out)
  const voices = ([['sawtooth', 1, 0.42], ['sawtooth', 1.007, 0.34], ['square', 0.5, 0.3], ['triangle', 2.01, 0.16]] as const)
    .map(([type, ratio, level]) => {
      const osc = ctx.createOscillator()
      osc.type = type
      const gain = ctx.createGain()
      gain.gain.value = level
      osc.connect(gain).connect(drivePipe)
      osc.start()
      return { frequency: osc.frequency, ratio }
    })

  return {
    ctx, out: out.gain, bus: out, engine: engine.gain, tone: tone.frequency, voices,
    wind: noise('bandpass', 700, 0.5), tyres: noise('bandpass', 1500, 7), gravel: noise('lowpass', 210, 1),
    gear: 0, cut: 0,
  }
}

/** A short note: the start lights, and the line. */
function note(frequency: number, length: number, delay = 0, level = 0.16) {
  if (!rig) return
  const { ctx, bus } = rig
  const at = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'square'
  osc.frequency.value = frequency
  gain.gain.setValueAtTime(level, at)
  gain.gain.setTargetAtTime(0, at + length * 0.6, length * 0.18)
  osc.connect(gain).connect(bus)
  osc.start(at)
  osc.stop(at + length * 1.8)
}
export const lightOn = () => note(440, 0.16)
export const lightsOut = () => note(880, 0.5)
export const lapDone = (best: boolean) => (best ? [659, 880, 1319] : [659, 880]).forEach((f, i) => note(f, 0.17, i * 0.12, 0.12))

const level = () => { rig?.out.setTargetAtTime(sound.on && !document.hidden ? 0.55 : 0, rig.ctx.currentTime, 0.05) }

export function startSound() {
  clearTimeout(resting)
  rig ??= build()
  rig.gear = 0
  void rig.ctx.resume()
  level()
  document.addEventListener('visibilitychange', level)
}

export function stopSound() {
  document.removeEventListener('visibilitychange', level)
  if (!rig) return
  rig.out.setTargetAtTime(0, rig.ctx.currentTime, 0.08)
  resting = window.setTimeout(() => void rig?.ctx.suspend(), 600)
}

export function setSound(on: boolean) {
  sound.on = on
  try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* private window: the choice just isn't kept */ }
  level()
}

/** Once per frame while driving. */
export function tuneSound() {
  if (!rig) return
  const now = rig.ctx.currentTime
  const speed = Math.abs(drive.speed)
  // Change up at the top of a gear and down a little late, so the box never hunts between two.
  if (speed > GEARS[rig.gear] && rig.gear < GEARS.length - 1) { rig.gear++; rig.cut = now + 0.06 }
  else if (rig.gear && speed < GEARS[rig.gear - 1] - 3) { rig.gear--; rig.cut = now + 0.03 }
  const low = rig.gear ? GEARS[rig.gear - 1] * 0.62 : 0
  const waiting = drive.countdown > 0
  // On the grid the driver holds the revs, with a slight flutter.
  const revs = waiting ? 0.42 + Math.sin(now * 11) * 0.035 : Math.min(1, Math.max(0.16, (speed - low) / (GEARS[rig.gear] - low)))
  const push = waiting ? 0.55 : drive.throttle
  const note = 92 + revs * 420
  for (const v of rig.voices) v.frequency.setTargetAtTime(note * v.ratio, now, 0.022)
  rig.tone.setTargetAtTime(480 + revs * 2300 + push * 1700, now, 0.04)
  rig.engine.setTargetAtTime(now < rig.cut ? 0.03 : 0.1 + push * 0.13 + revs * 0.05, now, now < rig.cut ? 0.006 : 0.03)

  const fast = Math.min(1, speed / 90)
  rig.wind.gain.setTargetAtTime(fast * fast * 0.3, now, 0.1)
  rig.wind.frequency.setTargetAtTime(500 + fast * 1100, now, 0.1)
  const slide = drive.off ? 0 : Math.max(0, Math.abs(drive.steer) - 0.62) * 2.6 * Math.min(1, Math.max(0, speed - 18) / 25)
  const lock = drive.keys.brake && speed > 20 && !drive.off ? 0.5 : 0
  rig.tyres.gain.setTargetAtTime(Math.min(0.42, slide * 0.4 + lock * 0.5), now, 0.05)
  rig.tyres.frequency.setTargetAtTime(1150 + fast * 700, now, 0.08)
  rig.gravel.gain.setTargetAtTime(drive.off ? Math.min(1, speed / 25) * 1.1 : 0, now, 0.04)
}
