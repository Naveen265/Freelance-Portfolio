/** What the free-drive overlay and the race loop say to each other. */
const KEY = 'nk-best-lap'
const stored = () => {
  try { return Number(localStorage.getItem(KEY)) || 0 } catch { return 0 }
}

export const drive = {
  keys: { left: false, right: false, gas: false, brake: false },
  touch: false,
  countdown: 0,
  /** Start lights showing on the gantry. */
  lights: 0,
  lapStart: 0,
  lap: 0,
  speed: 0,
  steer: 0,
  throttle: 0,
  /** Angle from where the car points to where the road goes. Feeds the steering assist. */
  aim: 0,
  off: false,
  wrongWay: false,
  last: 0,
  best: stored(),
  finish(ms: number) {
    drive.last = ms
    const best = !drive.best || ms < drive.best
    dispatchEvent(new CustomEvent('lap', { detail: best }))
    if (best) {
      drive.best = ms
      try { localStorage.setItem(KEY, String(ms)) } catch { /* private window: the time just isn't kept */ }
    }
  },
}
