/**
 * Scroll state for the WebGL stage. Every key is written by exactly one timeline,
 * so fast jumps between sections can't leave two of them fighting over a value.
 */
export const view = {
  launch: 0,
  build: 0,
  push: 0,
  /** The portrait breaking up into the finished app, while the camera pulls back from its orange screen. */
  toKey: 0,
  pull: 0,
  near: 0,
  /** The circuit board: how visible it is, which stop the camera is at, and how far the light has got. */
  board: 1,
  part: 0,
  press: 0,
  signal: 0,
  toGraft: 0,
  toContact: 0,
  burst: 0,
  dock: 1,
  graftTurn: 0,
  toBlack: 0,
  toPaper: 0,
  toNight: 0,
  race: 0,
  lap: 0,
  focus: 0,
  rise: 0,
  /** Set once the circuit is behind us, so the canvas goes back to the main scene. */
  past: 0,
  flag: 0,
  covered: false,
  driving: false,
  typedAt: -1e9,
  sent: false,
}

/** What the visitor's hand is doing to the stage. Not scroll state. */
export const hand = {
  x: 0,
  y: 0,
  on: false,
  /** The chip being explained, and the one being held. */
  chip: -1,
  held: -1,
  /** The sheet named by the word being pointed at in the introduction, and whether a mouse is over the scene. */
  sheet: -1,
  over: false,
  /** How many chips are in their sockets. */
  plugged: 0,
  /** Filled in by the board. `hit` gives a chip index, KEY for the button, or -1. */
  hit: (_x: number, _y: number): number => -1,
  grab: (_i: number) => {},
  drop: () => {},
  scatter: () => {},
  gather: () => {},
}
export const KEY = -2

export function pickChip(i: number) {
  if (hand.chip === i) return
  hand.chip = i
  dispatchEvent(new Event('chip'))
}

/** The visitor's own run through the page. */
export const run = {
  start: 0,
  reaction: 0,
  jumped: false,
  sectors: [0, 0],
  finish: 0,
}

export const lapTime = (ms: number) => {
  const s = Math.max(0, ms) / 1000
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(3).padStart(6, '0')}`
}
