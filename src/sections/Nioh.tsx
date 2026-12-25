import { useCallback, useEffect, useRef, useState } from 'react'
import { calm, scroller } from '../motion'
import { ask, type Turn } from '../nioh/ask'
import { actions, links, starters, type Action } from '../nioh/facts'
import { roam } from '../nioh/roam'
import { tour, whereabouts, type Stop } from '../nioh/tour'
import { canListen, canSpeak, dictate, speaker, warmUp, type Dictation, type Hearing } from '../nioh/voice'

type Mood = 'idle' | 'listening' | 'thinking' | 'talking'
const moods: Record<Mood, string> = {
  idle: 'Naveen’s dog, and an AI. Ask me anything about the work.',
  listening: 'Recording. Stop to edit it, or send it as it is.',
  thinking: 'Thinking…',
  talking: 'Talking…',
}

const hello: Turn = {
  role: 'assistant',
  text: 'Hi, I’m Nioh. I know Naveen’s work, innestolabs and the skills behind it. What would you like to know?',
}

function Face({ mood = 'idle', mouth = false }: { mood?: Mood; mouth?: boolean }) {
  return (
    <span className="nioh-face" data-mood={mood} data-mouth={mouth}>
      <img src="/nioh/nioh.webp" width="640" height="640" alt="" />
      <img className="nioh-blink" src="/nioh/blink.webp" width="640" height="640" alt="" />
      <img className="nioh-talk" src="/nioh/talk.webp" width="640" height="640" alt="" />
    </span>
  )
}

function go(action: Action) {
  if (action === 'call') return dispatchEvent(new Event('book-call'))
  if (action === 'drive') return dispatchEvent(new Event('drive'))
  const target = `#${action}`
  const el = document.querySelector<HTMLElement>(target)
  if (!el) return
  if (scroller.lenis) scroller.lenis.scrollTo(el, { duration: 1.8 })
  else el.scrollIntoView()
}

/** Bars that jump when words come in, and how long the recording has been going. */
function Recording({ words }: { words: string }) {
  const [seconds, setSeconds] = useState(0)
  const [loud, setLoud] = useState(false)
  useEffect(() => {
    const begun = Date.now()
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - begun) / 1000)), 250)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    if (!words) return
    setLoud(true)
    const timer = setTimeout(() => setLoud(false), 700)
    return () => clearTimeout(timer)
  }, [words])
  return (
    <span className="nioh-rec" data-loud={loud}>
      <span aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ animationDelay: `${-((i * 7) % 11) * 0.09}s` }} />)}</span>
      <time>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</time>
    </span>
  )
}

/** Naveen's dog, out for a walk around the page, and a chat when you call. */
export default function Nioh() {
  const [open, setOpen] = useState(false)
  const [turns, setTurns] = useState<Turn[]>([hello])
  const [draft, setDraft] = useState('')
  const [mood, setMood] = useState<Mood>('idle')
  const [mouth, setMouth] = useState(false)
  const [aloud, setAloud] = useState(false)
  const [note, setNote] = useState('')

  /** The speech bubble: which part of the page it is about, which line it is at, and whether it is showing. */
  const [tip, setTip] = useState<{ at: Stop; line: number; on: boolean }>({ at: 'top', line: 0, on: false })
  const line = tour[tip.at][tip.line]

  const button = useRef<HTMLButtonElement>(null)
  const says = useRef<HTMLDivElement>(null)
  const quiet = useRef(false)
  const heard = useRef(new Set<Stop>())
  const panel = useRef<HTMLDivElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  /** Set once the visitor has chosen, so using the mic doesn't overrule them. */
  const chose = useRef(false)
  const legs = useRef<ReturnType<typeof roam>>(undefined)
  const live = useRef({ turns, aloud, open, request: null as AbortController | null, ear: null as Dictation | null, voice: null as ReturnType<typeof speaker> | null })
  Object.assign(live.current, { turns, aloud, open })

  const hush = useCallback(() => {
    const l = live.current
    l.request?.abort()
    l.ear?.drop()
    l.voice?.stop()
    l.request = l.ear = l.voice = null
    setMood('idle')
  }, [])

  const send = useCallback(async (words: string) => {
    const text = words.trim().slice(0, 600)
    if (!text) return
    hush()
    setNote('')
    setDraft('')
    const history = [...live.current.turns, { role: 'user', text } satisfies Turn]
    const show = (reply: Omit<Turn, 'role'>) => setTurns([...history, { role: 'assistant', ...reply }])
    setTurns(history)
    setMood('thinking')
    const request = new AbortController()
    live.current.request = request
    const voice = canSpeak && live.current.aloud
      ? speaker(talking => setMood(m => (talking ? 'talking' : m === 'talking' ? 'idle' : m)), () => {
        live.current.voice = null
        setMood('idle')
      })
      : null
    live.current.voice = voice
    try {
      const reply = await ask(history.slice(1), partial => {
        if (request.signal.aborted) return
        show({ text: partial })
        voice?.feed(partial, false)
      }, request.signal)
      if (request.signal.aborted) return
      show(reply)
      live.current.request = null
      if (voice) voice.feed(reply.text, true)
      else setMood('idle')
    } catch {
      // Only a deliberate stop lands here, and hush() has already tidied up.
    }
  }, [hush])

  // Like dictation: what you say is written into the box, and nothing is sent until you send it.
  const record = () => {
    hush()
    warmUp()
    setNote('')
    setMood('listening')
    if (!chose.current && !aloud) setAloud(true)
    const before = draft.trim()
    live.current.ear = dictate(
      words => setDraft(`${before} ${words}`.trim().slice(0, 600)),
      (problem?: Hearing) => {
        live.current.ear = null
        setMood(m => (m === 'listening' ? 'idle' : m))
        if (problem === 'blocked') setNote('The microphone is blocked. Allow it in your browser’s site settings, or type to me.')
        if (problem === 'failed') setNote('I can’t hear anything in this browser. You can type to me instead.')
        // On a phone this would throw the keyboard up over the words.
        if (matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true })
      })
  }
  const stopRecording = () => {
    setMood('idle')
    live.current.ear?.stop()
  }
  const recording = mood === 'listening'
  const answering = mood === 'thinking' || mood === 'talking'

  const close = useCallback(() => {
    hush()
    setOpen(false)
    button.current?.focus({ preventScroll: true })
  }, [hush])

  // The mouth moves while Nioh speaks. Uneven timing reads as words, a steady beat reads as chewing.
  useEffect(() => {
    if (mood !== 'talking') return setMouth(false)
    let timer = 0
    const flap = () => {
      setMouth(m => !m)
      timer = window.setTimeout(flap, 80 + Math.random() * 120)
    }
    flap()
    return () => clearTimeout(timer)
  }, [mood])

  useEffect(() => {
    const walk = legs.current = roam(button.current!, says.current!)
    return walk.stop
  }, [])
  useEffect(() => legs.current?.away(open), [open])

  // A few lines about Naveen in each part of the page, once, and then the bubble goes. Closing it means no more of them.
  useEffect(() => {
    if (open) return setTip(t => ({ ...t, on: false }))
    const seen = heard.current
    const each = 4200
    let at: Stop = 'top'
    let on = false
    let line = 0
    let since = Date.now()
    const show = (next: boolean) => {
      on = next
      since = Date.now()
      legs.current?.talk(on)
      setTip({ at, line, on })
    }
    const timer = setInterval(() => {
      if (!document.documentElement.classList.contains('is-ready') || document.hidden) return
      const here = whereabouts()
      if (on) {
        const busy = says.current!.matches(':hover, :focus-within')
        if (here !== at || quiet.current) return show(false)
        // Something slid under it. If nobody has had time to read it, it may come back once there is room.
        if (at !== 'top' && !busy && !legs.current?.fits()) {
          if (line === 0) seen.delete(at)
          return show(false)
        }
        if (busy) since = Math.max(since, Date.now() - each + 1500)
        if (Date.now() - since < each) return
        if (line === tour[at].length - 1) return show(false)
        line++
        return show(true)
      }
      if (!here || quiet.current || seen.has(here)) { at = here ?? at; since = Date.now(); return }
      if (here !== at || line) { at = here; line = 0; since = Date.now(); return setTip({ at, line, on }) }
      if (Date.now() - since > 700 && legs.current?.fits()) { seen.add(at); show(true) }
    }, 300)
    return () => { clearInterval(timer); legs.current?.talk(false) }
  }, [open])
  const hushTip = () => {
    quiet.current = true
    legs.current?.talk(false)
    setTip(t => ({ ...t, on: false }))
    button.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (!open) return
    const el = panel.current!
    if (matchMedia('(pointer: fine)').matches) input.current?.focus({ preventScroll: true })
    else el.focus({ preventScroll: true })
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const { ear } = live.current
      if (!ear) return close()
      setMood('idle')
      ear.stop()
    }
    // The on-screen keyboard covers fixed elements on phones, so follow the part that is still visible.
    const fit = () => {
      const v = visualViewport
      if (!v) return
      el.style.setProperty('--visible', `${v.height}px`)
      el.style.setProperty('--offset', `${v.offsetTop}px`)
    }
    const away = () => { if (document.hidden) hush() }
    fit()
    addEventListener('keydown', key)
    addEventListener('drive', close)
    document.addEventListener('visibilitychange', away)
    visualViewport?.addEventListener('resize', fit)
    visualViewport?.addEventListener('scroll', fit)
    return () => {
      removeEventListener('keydown', key)
      removeEventListener('drive', close)
      document.removeEventListener('visibilitychange', away)
      visualViewport?.removeEventListener('resize', fit)
      visualViewport?.removeEventListener('scroll', fit)
    }
  }, [open, close, hush])

  useEffect(() => {
    // Start at the latest question, so a long reply is read from its first line.
    const box = log.current
    const asked = box && [...box.querySelectorAll<HTMLElement>('[data-who="user"]')].pop()
    box?.scrollTo({ top: asked ? asked.offsetTop - box.offsetTop - 14 : 0, behavior: calm ? 'auto' : 'smooth' })
  }, [turns, open, mood])

  useEffect(() => hush, [hush])

  const act = (action: Action) => {
    if (action === 'drive' || matchMedia('(max-width: 860px)').matches) close()
    else hush()
    go(action)
  }

  return (
    <>
      <button
        className="nioh-call" type="button" ref={button} data-act="sit" data-away="true" data-says={tip.on}
        aria-haspopup="dialog" aria-label="Ask Nioh, Naveen’s dog and AI assistant"
        onClick={() => { warmUp(); setOpen(true) }}
      >
        <span className="nioh-label">Ask Nioh</span>
        <Face />
        <span className="nioh-pose" />
        <span className="nioh-zzz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span>
      </button>

      <div className="nioh-says" ref={says} data-on={tip.on} role="note" aria-label="Nioh says">
        <p key={line.say}><span className="nioh-long">{line.say}</span><span className="nioh-brief">{line.brief}</span></p>
        <button className="nioh-more" type="button" onClick={() => { warmUp(); setOpen(true); void send(line.ask) }}>{line.link}</button>
        <button className="nioh-hush" type="button" aria-label="Close, and stop these messages" onClick={hushTip}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 6.5 11 11M17.5 6.5l-11 11" /></svg>
        </button>
      </div>

      {open && (
        <div className="nioh" role="dialog" aria-label="Chat with Nioh" tabIndex={-1} ref={panel} data-lenis-prevent>
          <header className="nioh-head">
            <span className="nioh-name" aria-hidden="true">NIOH</span>
            <Face mood={mood} mouth={mouth} />
            <div className="nioh-tools">
              <button type="button" onClick={close}>Close</button>
            </div>
          </header>
          <p className="nioh-mood" role="status">{note || moods[mood]}</p>
          <div className="nioh-log" role="log" aria-live="polite" ref={log} tabIndex={0} aria-label="Conversation">
            {turns.map((turn, i) => (
              <div key={i} className="nioh-turn" data-who={turn.role}>
                <p>{turn.text}</p>
                {Boolean(turn.actions?.length) && (
                  <div className="nioh-next">
                    {turn.actions!.map(a => (links[a]
                      ? <a key={a} className="button" href={links[a]} target="_blank" rel="noopener">{actions[a]}</a>
                      : <button key={a} className="button" type="button" onClick={() => act(a)}>{actions[a]}</button>))}
                  </div>
                )}
              </div>
            ))}
            {turns.length === 1 && (
              <ul className="nioh-starters">
                {starters.map(s => <li key={s}><button type="button" onClick={() => send(s)}>{s}</button></li>)}
              </ul>
            )}
            {mood === 'thinking' && turns[turns.length - 1].role === 'user' && (
              <p className="nioh-wait" aria-hidden="true"><i /><i /><i /></p>
            )}
          </div>
          <form className="nioh-form" data-recording={recording} onSubmit={e => { e.preventDefault(); void send(draft) }}>
            <textarea
              ref={input} rows={1} maxLength={600} value={draft} aria-label="Your question"
              placeholder={recording ? 'Say it out loud…' : 'Ask Nioh anything'}
              onChange={e => {
                // Typing takes over from talking.
                if (live.current.ear) { live.current.ear.drop(); live.current.ear = null; setMood('idle') }
                setDraft(e.target.value)
              }}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(draft) } }}
            />
            <div className="nioh-bar">
              {recording ? <Recording words={draft} /> : canSpeak && (
                <button
                  className="nioh-aloud" type="button" aria-pressed={aloud}
                  onClick={() => { chose.current = true; warmUp(); if (aloud) { live.current.voice?.stop(); if (mood === 'talking') setMood('idle') } setAloud(!aloud) }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" />{aloud ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /> : <path d="m16 9.5 5 5M21 9.5l-5 5" />}</svg>
                  {aloud ? 'Reads aloud' : 'Silent'}
                </button>
              )}
              {recording ? (
                <button className="nioh-stop" type="button" onClick={stopRecording}><i />Stop</button>
              ) : canListen && (
                <button className="nioh-mic" type="button" aria-label="Record your question" onClick={record}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z" /><path d="M5.5 10.5v.5a6.5 6.5 0 0 0 13 0v-.5M12 17.5V21" /></svg>
                </button>
              )}
              {answering && !draft.trim() ? (
                <button className="nioh-send" type="button" aria-label="Stop the answer" onClick={hush}><i /></button>
              ) : (
                <button className="nioh-send" type="submit" aria-label="Send" disabled={!draft.trim()}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" /></svg>
                </button>
              )}
            </div>
          </form>
          <p className="nioh-small">Nioh is an AI and can be wrong. Voice uses your browser’s own speech service.</p>
        </div>
      )}
    </>
  )
}
