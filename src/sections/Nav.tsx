import { useEffect, useState } from 'react'
import { Mark } from '../brand'
import { ScrollTrigger } from '../motion'

const links = [
  ['#studio', 'Studio'],
  ['#work', 'Work'],
  ['#career', 'Career'],
]

export default function Nav() {
  const [open, setOpen] = useState(false)
  const [tone, setTone] = useState('orange')

  useEffect(() => {
    const triggers = [...document.querySelectorAll<HTMLElement>('[data-tone]')].map(el =>
      ScrollTrigger.create({
        trigger: el,
        start: el.id === 'studio' ? 'top 22%' : 'top 40px',
        end: el.id === 'top' ? '44% 40px' : 'bottom 40px',
        onToggle: self => {
          if (self.isActive) setTone(el.dataset.tone!)
          else if (el.id === 'top' && self.direction > 0) setTone('dark')
        },
      }))
    return () => triggers.forEach(t => t.kill())
  }, [])

  useEffect(() => {
    if (!open) return
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', close)
    return () => removeEventListener('keydown', close)
  }, [open])

  return (
    <header className="nav" data-on={open ? 'dark' : tone} data-open={open}>
      <a className="nav-home" href="#top" aria-label="Naveen John Kennedy, back to top">
        <Mark />
      </a>
      <nav id="menu" aria-label="Main">
        {links.map(([href, label]) => (
          <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>
        ))}
        <a className="nav-cta" href="#contact" onClick={() => setOpen(false)}>Start a project</a>
      </nav>
      <button className="nav-toggle" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>
        {open ? 'Close' : 'Menu'}
      </button>
    </header>
  )
}
