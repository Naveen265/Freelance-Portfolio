/**
 * Scroll state for the WebGL stage. Every key is written by exactly one timeline,
 * so fast jumps between sections can't leave two of them fighting over a value.
 */
export const view = {
  build: 0,
  push: 0,
  toNk: 0,
  toGraft: 0,
  toContact: 0,
  burst: 0,
  dock: 1,
  nkTurn: 0,
  graftTurn: 0,
  toBlack: 0,
  toPaper: 0,
  toNight: 0,
  active: true,
  typedAt: -1e9,
  sent: false,
}
