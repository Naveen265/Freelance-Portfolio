/**
 * The Calendly event visitors book.
 * Left empty, the form falls back to asking for a time that suits them.
 */
export const CALENDLY: string = 'https://calendly.com/naveenjohnken/30min'

type Prefill = { name: string; email: string; customAnswers?: Record<string, string> }
type Widget = { initInlineWidget: (o: { url: string; parentElement: HTMLElement; prefill: Prefill; resize?: boolean }) => void }
declare global { interface Window { Calendly?: Widget } }

let loading: Promise<Widget> | undefined
/** Calendly's script is fetched only once somebody is about to book. */
export function calendar() {
  loading ??= new Promise<Widget>((ok, no) => {
    const script = document.createElement('script')
    script.src = 'https://assets.calendly.com/assets/external/widget.js'
    script.async = true
    script.onload = () => (window.Calendly ? ok(window.Calendly) : no(new Error('Calendly did not start')))
    script.onerror = () => { loading = undefined; script.remove(); no(new Error('Calendly could not be reached')) }
    document.head.append(script)
  })
  return loading
}

/** The site's colours. On black, Calendly tints its day buttons purple, so the calendar sits on off-white. */
export const calendarUrl = () => {
  const url = new URL(CALENDLY)
  for (const [k, v] of [['background_color', 'f5f5f0'], ['text_color', '0a0a0b'], ['primary_color', 'ff4d2e']]) url.searchParams.set(k, v)
  return url.toString()
}
