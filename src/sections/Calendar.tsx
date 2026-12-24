import { useEffect, useRef, useState } from 'react'
import { CALENDLY, calendar, calendarUrl } from '../booking'

export type Guest = { name: string; email: string; about: string; /** Whether their message reached me by email. */ sent: boolean }

/** Calendly's own calendar, with what the visitor already typed filled in. */
export default function Calendar({ guest, onBooked, onBack }: { guest: Guest; onBooked: () => void; onBack: () => void }) {
  const frame = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [state, setState] = useState<'loading' | 'open' | 'booked' | 'failed'>('loading')
  const booked = useRef(onBooked)
  booked.current = onBooked

  useEffect(() => {
    let live = true
    const box = frame.current!
    heading.current?.focus({ preventScroll: true })
    heading.current?.scrollIntoView({ block: 'start' })
    calendar()
      .then(c => {
        if (!live) return
        box.replaceChildren()
        c.initInlineWidget({
          url: calendarUrl(), parentElement: box, resize: true,
          prefill: { name: guest.name, email: guest.email, customAnswers: guest.about ? { a1: guest.about } : undefined },
        })
      })
      .catch(() => { if (live) setState('failed') })
    // Calendly's script hands over these details just once, often before its page is listening.
    // Sending them again when the page reports in means they always arrive.
    const fill = () => box.querySelector('iframe')?.contentWindow?.postMessage(
      { event: 'calendly.prefill', payload: { name: guest.name, email: guest.email, ...(guest.about && { a1: guest.about }) } },
      'https://calendly.com',
    )
    const hear = (e: MessageEvent) => {
      if (e.origin !== 'https://calendly.com' || typeof e.data?.event !== 'string') return
      if (e.data.event === 'calendly.event_type_viewed' || e.data.event === 'calendly.date_and_time_selected') fill()
      if (e.data.event === 'calendly.event_type_viewed') setState(s => (s === 'loading' ? 'open' : s))
      if (e.data.event === 'calendly.event_scheduled') {
        setState('booked')
        booked.current()
      }
    }
    addEventListener('message', hear)
    return () => {
      live = false
      removeEventListener('message', hear)
      box.replaceChildren()
    }
  }, [guest])

  return (
    <div className="booking">
      <h2 ref={heading} tabIndex={-1}>{state === 'booked' ? 'You’re booked.' : 'Pick a time.'}</h2>
      <p role="status">
        {state === 'booked' ? 'The invite is on its way to your email. Talk soon.'
          : state === 'failed' ? `The calendar didn’t load here. ${guest.sent ? 'Your message did reach me, and you can still book on Calendly.' : 'You can still book on Calendly, or write to naveen.john@innestolabs.com.'}`
            : `${guest.sent ? 'Got your message. ' : ''}Choose a slot below and it goes straight into my calendar.`}
      </p>
      <div className="booking-frame" ref={frame} data-state={state} hidden={state === 'failed'} />
      <div className="booking-links">
        {state !== 'booked' && <a className={state === 'failed' ? 'button' : 'text-link'} href={CALENDLY} target="_blank" rel="noopener">Open Calendly in a new tab</a>}
        <button className="text-link" type="button" onClick={onBack}>{state === 'booked' ? 'Send another message' : 'Back to the form'}</button>
      </div>
    </div>
  )
}
