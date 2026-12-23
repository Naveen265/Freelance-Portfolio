import { useState } from 'react'
import { gsap, useScene } from '../motion'
import { view } from '../gl/view'
import lockup from '../../brand/svg/horizontal/nk-horizontal-on-dark.svg'

const budgets = ['Under $2K', '$2K to $5K', '$5K to $10K', 'Over $10K', 'Not sure yet']
const kinds = ['Website', 'Web app or dashboard', 'Online store', 'Mobile app', 'Something else']

type Status = { kind: 'idle' | 'sending' | 'sent' | 'error'; text: string }

export default function Contact() {
  const [status, setStatus] = useState<Status>({ kind: 'idle', text: '' })
  const root = useScene<HTMLElement>((el, wide) => {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'top top', scrub: 0.6 },
    })
      .to(view, { toNight: 1, duration: 0.01 }, 0)
      .fromTo('.contact h2', { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5 }, 0.4)
    if (wide) {
      tl.to(view, { toContact: 1, duration: 0.7 }, 0.3)
    }
  })

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    const get = (key: string) => String(data.get(key) ?? '').trim()
    setStatus({ kind: 'sending', text: 'Sending…' })
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: 'efbd9bd5-b618-46c9-a54f-bce3e807670e',
          subject: `New project inquiry from ${get('name')}`,
          from_name: get('name'),
          name: get('name'),
          email: get('email'),
          project_type: get('kind') || 'N/A',
          budget: get('budget') || 'N/A',
          message: get('message'),
        }),
      })
      const json = await res.json()
      if (!json.success) throw new Error(json.message)
      form.reset()
      view.sent = true
      setStatus({ kind: 'sent', text: 'Sent. I’ll reply within 24 hours on weekdays.' })
    } catch {
      setStatus({ kind: 'error', text: 'That didn’t send. Email naveen.john@innestolabs.com and it’ll reach me directly.' })
    }
  }

  return (
    <section className="contact" id="contact" data-tone="contact" ref={root}>
      <div className="contact-main">
        <h2>Tell me what you’re building.</h2>
        <form onSubmit={submit} onInput={() => { view.typedAt = performance.now(); view.sent = false }}>
          <label>Your name<input name="name" autoComplete="name" required /></label>
          <label>Email<input name="email" type="email" autoComplete="email" required /></label>
          <label>What do you need?
            <select name="kind">{kinds.map(k => <option key={k}>{k}</option>)}</select>
          </label>
          <label>Budget
            <select name="budget" defaultValue="Not sure yet">{budgets.map(b => <option key={b}>{b}</option>)}</select>
          </label>
          <label className="full">The project<textarea name="message" rows={3} required placeholder="What it’s for, and when you need it" /></label>
          <div className="full form-end">
            <button className="button" disabled={status.kind === 'sending'}>Send it to me</button>
            <p role="status" data-kind={status.kind}>{status.text}</p>
          </div>
        </form>
        <p className="contact-direct">
          Or write to <a className="text-link" href="mailto:naveen.john@innestolabs.com">naveen.john@innestolabs.com</a>.
          I’m also open to full-time engineering roles.
        </p>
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
