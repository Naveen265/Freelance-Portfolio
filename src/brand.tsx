/** Outlines from brand/svg/mark, shared by the inline logo and the particle stage. */
export const N = 'M0 7A7 7 0 0 1 7 0L24.044 0A5 5 0 0 1 28.425 2.59L57.371 55.221A3 3 0 0 0 63 53.775L63 5A5 5 0 0 1 68 0L77 0A5 5 0 0 1 82 5L82 93A7 7 0 0 1 75 100L57.956 100A5 5 0 0 1 53.575 97.41L24.629 44.779A3 3 0 0 0 19 46.225L19 95A5 5 0 0 1 14 100L5 100A5 5 0 0 1 0 95Z'
export const CHEVRON = 'M91.818 52.754A5 5 0 0 1 91.818 47.246L121.518 2.246A5 5 0 0 1 125.691 0L141.567 0A4 4 0 0 1 144.906 6.203L117.454 47.797A4 4 0 0 0 117.454 52.203L144.906 93.797A4 4 0 0 1 141.567 100L125.691 100A5 5 0 0 1 121.518 97.754Z'
export const GRAFT = 'M39 0H56A56 56 0 0 1 112 56V112H76V58A20 20 0 0 0 36 58V112H0V39H16A23 23 0 0 0 39 16Z'

export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 146 100" aria-hidden="true">
      <path fill="currentColor" d={N} />
      <path className="mark-chevron" d={CHEVRON} />
    </svg>
  )
}

export function GraftMark() {
  return (
    <svg className="graft-mark" viewBox="0 0 112 112" aria-hidden="true">
      <path fill="currentColor" d={GRAFT} />
      <circle cx="16" cy="16" r="16" className="graft-dot" />
    </svg>
  )
}
