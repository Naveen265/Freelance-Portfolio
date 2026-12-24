import { useEffect, useState } from 'react'
import { gsap, scroller, useScene } from '../motion'
import { view } from '../gl/view'
import { CALENDLY } from '../booking'
import Calendar, { type Guest } from './Calendar'
import lockup from '../../brand/svg/horizontal/nk-horizontal-on-dark.svg'

const budgets = ['Under $2K', '$2K to $5K', '$5K to $10K', 'Over $10K', 'Not sure yet']
const CALL = 'A 30-minute call'
const kinds = ['Website', 'Web app or dashboard', 'Online store', 'Mobile app', 'Something else', CALL]

type Status = { kind: 'idle' | 'sending' | 'sent' | 'error'; text: string }

export default function Contact() {
  const [status, setStatus] = useState<Status>({ kind: 'idle', text: '' })
  const [kind, setKind] = useState(kinds[0])
  const call = kind === CALL
  /** Who is booking, once their message is in. `picking` shows them the calendar. */
  const [guest, setGuest] = useState<Guest | null>(null)
  const [picking, setPicking] = useState(false)
  const root = useScene<HTMLElement>((el, wide) => {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'top top', scrub: 0.6 },
    })
      .fromTo('.contact h2', { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5 }, 0.4)
    if (wide) {
      tl.to(view, { toContact: 1, duration: 0.7 }, 0.3)
    }
  })

  // "Book a call" buttons elsewhere on the page land here with the form already set up.
  useEffect(() => {
    const book = () => {
      setKind(CALL)
      setPicking(false)
      const go = scroller.lenis
      const focus = () => document.querySelector<HTMLInputElement>('.contact [name="name"]')?.focus({ preventScroll: true })
      if (go) go.scrollTo('#contact', { duration: 1.8, onComplete: focus })
      else { document.querySelector('#contact')?.scrollIntoView(); focus() }
    }
    addEventListener('book-call', book)
    return () => removeEventListener('book-call', book)
  }, [])

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const get = (key: string) => String(data.get(key) ?? '').trim()
    setStatus({ kind: 'sending', text: 'Sending…' })
    const who = { name: get('name'), email: get('email'), about: get('message') }
    const pick = (sent: boolean) => { setGuest({ ...who, sent }); setPicking(true); setStatus({ kind: 'idle', text: '' }) }
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: 'efbd9bd5-b618-46c9-a54f-bce3e807670e',
          subject: `${call ? 'Call request' : 'New project inquiry'} from ${get('name')}`,
          from_name: get('name'),
          name: get('name'),
          email: get('email'),
          project_type: get('kind') || 'N/A',
          ...(call
            ? { preferred_time: CALENDLY ? 'Choosing a time on Calendly now' : get('when').replace('T', ' '), timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }
            : { budget: get('budget') || 'N/A' }),
          message: get('message') || 'N/A',
        }),
      })
      const json = await res.json()
      if (!json.success) throw new Error(json.message)
      form.reset()
      view.sent = true
      if (call && CALENDLY) return pick(true)
      if (CALENDLY) setGuest({ ...who, sent: true })
      setStatus({ kind: 'sent', text: call ? 'Sent. I’ll confirm the time by email within 24 hours on weekdays.' : 'Sent. I’ll reply within 24 hours on weekdays.' })
    } catch {
      // Booking matters more than the email about it, and Calendly tells me by itself.
      if (call && CALENDLY) return pick(false)
      setStatus({ kind: 'error', text: 'That didn’t send. Email naveen.john@innestolabs.com and it’ll reach me directly.' })
    }
  }

  return (
    <section className="contact" id="contact" data-tone="contact" ref={root}>
      <div className="contact-main">
        {picking && guest ? (
          <Calendar guest={guest} onBooked={() => { view.sent = true }} onBack={() => { setPicking(false); setGuest(null) }} />
        ) : <>
        <h2>{call ? <>Book a <span className="nowrap">30-minute</span> call.</> : 'Tell me what you’re building.'}</h2>
        <form onSubmit={submit} onInput={() => { view.typedAt = performance.now(); view.sent = false }}>
          <label>Your name<input name="name" autoComplete="name" required /></label>
          <label>Email<input name="email" type="email" autoComplete="email" required /></label>
          <label className={call && CALENDLY ? 'full' : undefined}>What do you need?
            <select name="kind" value={kind} onChange={e => setKind(e.target.value)}>{kinds.map(k => <option key={k}>{k}</option>)}</select>
          </label>
          {call && CALENDLY ? null : call ? (
            <label>A time that suits you<input name="when" type="datetime-local" required /></label>
          ) : (
            <label>Budget
              <select name="budget" defaultValue="Not sure yet">{budgets.map(b => <option key={b}>{b}</option>)}</select>
            </label>
          )}
          <label className="full">{call ? 'What should we talk about?' : 'The project'}
            <textarea name="message" rows={3} required={!call} placeholder={call ? 'Optional' : 'What it’s for, and when you need it'} />
          </label>
          <div className="full form-end">
            <button className="button" disabled={status.kind === 'sending'}>{call ? (CALENDLY ? 'Choose a time' : 'Ask for this time') : 'Send it to me'}</button>
            <p role="status" data-kind={status.kind}>{status.text}</p>
            {status.kind === 'sent' && guest && (
              <button className="button button-paper" type="button" onClick={() => setPicking(true)}>Book a call about it</button>
            )}
          </div>
        </form>
        <p className="contact-direct">
          Or write to <a className="text-link" href="mailto:naveen.john@innestolabs.com">naveen.john@innestolabs.com</a>.
          I’m also open to full-time engineering roles, and can start right away.
        </p>
        </>}
      </div>
      <footer>
        <a className="footer-home" href="#top" aria-label="Back to top"><img src={lockup} width="224" height="28" alt="Naveen John Kennedy" /></a>
        <p>© 2026, built in Chennai</p>
        <nav aria-label="Elsewhere">
          <a href="https://innestolabs.com/" target="_blank" rel="noopener">innestolabs</a>
          <a href="https://www.linkedin.com/in/naveen-j-322b86210/" target="_blank" rel="noopener">LinkedIn</a>
          <a href="https://github.com/Naveen265" target="_blank" rel="noopener">GitHub</a>
        </nav>
      </footer>
    </section>
  )
}
