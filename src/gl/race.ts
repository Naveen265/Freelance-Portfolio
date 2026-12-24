import { Group, Matrix4, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import type { Car } from './car'
import {
  bendAt, HALF_WIDTH, headingAt, LAP_METRES, nearest, pointAt, SAMPLES, type Circuit,
} from './circuit'
import { drive } from './drive'
import { stops } from './lap'
import { view } from './view'

const UP = new Vector3(0, 1, 0)
const NORTH = new Vector3(0, 0, -1)

/** Moves the car round the circuit, by scroll or by hand, and keeps the camera on it. */
export function createRace(car: Car, circuit: Circuit) {
  const camera = new PerspectiveCamera(40, 1, 0.2, 2400)
  const rig = new Group()
  circuit.scene.add(rig)

  const p = new Vector3()
  const h = new Vector3()
  const eye = new Vector3()
  const look = new Vector3()
  const chaseEye = new Vector3()
  const chaseLook = new Vector3()
  const m = new Matrix4()
  const chaseTurn = new Quaternion()
  const airTurn = new Quaternion()
  let shownLap = 0
  let speed = 0
  let steer = 0
  let roll = 0

  // Free driving. Heading is the direction of travel in the ground plane.
  const me = { x: 0, z: 0, heading: 0, v: 0, steer: 0, index: 0, checkpoint: 0, shake: 0 }
  let wasDriving = false

  function reset() {
    pointAt(0.997, p)
    headingAt(0.997, h)
    Object.assign(me, { x: p.x, z: p.z, heading: Math.atan2(h.z, h.x), v: 0, steer: 0, index: SAMPLES - 3, checkpoint: 0, shake: 0 })
    Object.assign(drive, { lapStart: 0, lap: 0, speed: 0, steer: 0, throttle: 0, off: false, wrongWay: false })
    camera.up.copy(UP)
    chaseEye.set(p.x - h.x * 11, 3.4, p.z - h.z * 11)
    chaseLook.set(p.x + h.x * 10, 1.2, p.z + h.z * 10)
  }

  function physics(dt: number, now: number) {
    const held = drive.countdown > 0
    const { left, right, gas, brake } = drive.keys
    const input = (right ? 1 : 0) - (left ? 1 : 0)
    pointAt(me.index / SAMPLES + (7 + Math.abs(me.v) * 0.42) / LAP_METRES, p)
    const bearing = Math.atan2(p.z - me.z, p.x - me.x) - me.heading
    drive.aim = Math.atan2(Math.sin(bearing), Math.cos(bearing))
    const assist = Math.max(-1, Math.min(1, drive.aim * 1.5)) * (drive.touch ? 1 : 0.4)
    const want = input || assist
    me.steer += (want - me.steer) * Math.min(1, dt * (input ? 6.5 : 10))
    const near = nearest(me.x, me.z, me.index)
    me.index = near.index
    const off = near.distance > HALF_WIDTH + 1.4
    // On a phone the car brakes for corners by itself, so two thumbs are enough.
    let sharpest = 0
    if (drive.touch) for (let k = 0; k < 9; k++) sharpest = Math.max(sharpest, Math.abs(bendAt((me.index + 3 + k * Math.max(1, me.v / 14)) / SAMPLES)))
    const tooFast = drive.touch && me.v > Math.sqrt(34 / Math.max(sharpest, 0.004))
    if (tooFast) me.v -= 40 * dt
    const throttle = !held && !tooFast && (gas || drive.touch) && !brake
    if (throttle) me.v += 27 * (1 - me.v / 94) * dt
    if (brake) me.v = Math.max(-6, me.v - 52 * dt)
    if (!throttle && !brake) me.v -= Math.sign(me.v) * Math.min(Math.abs(me.v), 7 * dt)
    if (off && me.v > 16) me.v -= (me.v - 16) * 2.6 * dt
    // Grip gives a tighter turn the slower you arrive, so braking for the hairpins pays.
    const yaw = me.steer * Math.min(1.75, 44 / Math.max(8, Math.abs(me.v))) * Math.min(1, Math.abs(me.v) / 6) * Math.sign(me.v || 1)
    me.heading += yaw * dt
    if (Math.abs(me.steer) > 0.6 && me.v > 30) me.v -= 9 * dt
    me.x += Math.cos(me.heading) * me.v * dt
    me.z += Math.sin(me.heading) * me.v * dt
    if (near.distance > 34) {
      // Marshals put you back on the road.
      pointAt(near.index / SAMPLES, p)
      headingAt(near.index / SAMPLES, h)
      Object.assign(me, { x: p.x, z: p.z, heading: Math.atan2(h.z, h.x), v: 8 })
    }
    me.shake = off ? Math.min(1, Math.abs(me.v) / 20) : me.shake * 0.85

    const lap = me.index / SAMPLES
    if (!held && !drive.lapStart && lap < 0.5) drive.lapStart = now
    // Quarters have to be crossed in order for a lap to count.
    if (me.checkpoint < 3 && lap > (me.checkpoint + 1) * 0.25 && lap < (me.checkpoint + 1) * 0.25 + 0.12) me.checkpoint++
    if (me.checkpoint === 3 && lap < 0.1) {
      drive.finish(now - drive.lapStart)
      drive.lapStart = now
      me.checkpoint = 0
    }
    headingAt(lap, h)
    drive.wrongWay = me.v > 4 && Math.cos(me.heading) * h.x + Math.sin(me.heading) * h.z < -0.4
    drive.off = off
    drive.lap = lap
    drive.speed = me.v
    drive.steer = me.steer
    drive.throttle = throttle ? 1 : 0
  }

  function update(now: number, dt: number, aspect: number) {
    const wide = aspect > 0.95
    camera.aspect = aspect
    camera.fov = (wide ? 40 : 62) + (view.driving ? Math.min(14, Math.abs(speed) * 0.17) : 0)
    camera.updateProjectionMatrix()
    if (view.driving && !wasDriving) reset()
    if (!view.driving && wasDriving) shownLap = view.lap
    wasDriving = view.driving

    let t: number
    let rise = view.rise
    if (view.driving) {
      physics(dt, now)
      t = me.index / SAMPLES
      speed = me.v
      steer = me.steer
      rise = 0
      p.set(me.x, 0, me.z)
      h.set(Math.cos(me.heading), 0, Math.sin(me.heading))
    } else {
      const before = shownLap
      shownLap += (view.lap - shownLap) * Math.min(1, dt * 14)
      if (Math.abs(view.lap - shownLap) > 0.3) shownLap = view.lap
      const moved = ((shownLap - before) * LAP_METRES) / Math.max(dt, 0.001)
      speed += (Math.min(110, Math.max(-60, moved)) - speed) * 0.2
      t = shownLap
      steer += (Math.max(-1, Math.min(1, bendAt(t) * 16)) - steer) * 0.2
      pointAt(t, p)
      headingAt(t, h)
    }

    roll += (speed * dt) / 0.36
    const angle = Math.atan2(-h.z, h.x)
    car.root.matrixAutoUpdate = true
    car.root.position.copy(p)
    car.root.position.y = me.shake * (Math.random() - 0.5) * 0.06
    car.root.rotation.set(steer * Math.min(1, Math.abs(speed) / 60) * 0.02, angle, 0)
    // From the air the car is a marker, so it grows as the camera climbs.
    car.root.scale.setScalar(1 + rise ** 2 * 7)
    car.root.updateMatrixWorld()
    car.spinners.forEach(s => { s.rotation.z = -roll })
    car.flap(Math.min(1, Math.abs(speed) / 75), now / 1000)
    car.steerers.forEach(s => { s.rotation.y = -steer * 0.34 })
    circuit.shadow.position.set(p.x, 0.045, p.z)
    circuit.shadow.rotation.y = angle

    // Chase camera. At each stop it leans left so the screen and the car share the right of the frame.
    const f = view.driving ? 0 : view.focus
    const back = 10.5 + f * (wide ? 0.6 : -1) + Math.min(2, Math.abs(speed) * 0.02)
    const side = f * (wide ? -5.6 : 1.5)
    const height = 3.3 + f * (wide ? -0.7 : 0.6)
    if (view.driving) {
      chaseEye.lerp(eye.set(p.x - h.x * back, height, p.z - h.z * back), 1 - Math.exp(-dt * 13))
      chaseLook.lerp(look.set(p.x + h.x * 11, 1.1, p.z + h.z * 11), 1 - Math.exp(-dt * 11))
      const j = me.shake * 0.12
      chaseEye.y += (Math.random() - 0.5) * j
    } else {
      pointAt(t - back / LAP_METRES, chaseEye)
      headingAt(t - (back * 0.4) / LAP_METRES, look)
      chaseEye.set(chaseEye.x - look.z * side, height, chaseEye.z + look.x * side)
      pointAt(t + 12 / LAP_METRES, chaseLook)
      const aim = f * (wide ? 2.6 : 8.3)
      chaseLook.set(chaseLook.x - h.z * aim, 1.4 + f * (wide ? 1.1 : -1.8), chaseLook.z + h.x * aim)
    }
    m.lookAt(chaseEye, chaseLook, UP)
    chaseTurn.setFromRotationMatrix(m)
    if (rise > 0) {
      const k = rise * rise * (3 - 2 * rise)
      const half = Math.tan((camera.fov * Math.PI) / 360)
      // The logo block is about 460 m wide and 440 m tall with its link roads.
      const top = Math.max(wide ? 262 / half : 0, (wide ? 262 : 250) / (half * aspect))
      const shift = wide ? -top * half * aspect * 0.4 : 0
      eye.set(shift + 8, top, wide ? 6 : top * half * 0.26)
      m.lookAt(eye, look.set(eye.x, 0, eye.z), NORTH)
      airTurn.setFromRotationMatrix(m)
      camera.position.lerpVectors(chaseEye, eye, k ** 1.6)
      camera.quaternion.slerpQuaternions(chaseTurn, airTurn, Math.min(1, k * 1.5))
    } else {
      camera.position.copy(chaseEye)
      camera.quaternion.copy(chaseTurn)
    }
    circuit.rush(car.root.matrixWorld, rise > 0.05 ? 0 : Math.abs(speed), dt)
    circuit.light(rise)
    circuit.startLights(view.driving ? drive.lights : 5)
  }

  return { camera, update, nearStop: () => stops.findIndex(s => Math.abs(s - shownLap) < 0.02) }
}
