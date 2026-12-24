/** Nioh's ears and voice, both from the browser itself, so nothing is downloaded and nothing costs money. */
type Heard = { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }
type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: Heard) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
const Recogniser = (window as unknown as Record<string, (new () => Recognition) | undefined>)
const Listener = Recogniser.SpeechRecognition ?? Recogniser.webkitSpeechRecognition

export const canListen = Boolean(Listener)
export const canSpeak = 'speechSynthesis' in window

export type Hearing = 'blocked' | 'failed'
export type Dictation = ReturnType<typeof dictate>

/**
 * Writes down what is said until told to stop. A pause never ends it: browsers give up after a few quiet
 * seconds, so it quietly starts again. `onOver` runs once, when the last words are in or something went wrong.
 */
export function dictate(onWords: (text: string) => void, onOver: (problem?: Hearing) => void) {
  // Chrome on Android repeats itself in continuous mode, so there it takes one phrase at a time.
  const continuous = !/Android/i.test(navigator.userAgent)
  let kept = ''
  let phrase = ''
  let stopping = false
  let over = false
  let begun = 0
  let stumbles = 0
  let ear: Recognition

  const words = () => `${kept} ${phrase}`.replace(/\s+/g, ' ').trim()
  const finish = (problem?: Hearing) => {
    if (over) return
    over = true
    onOver(problem)
  }
  const begin = () => {
    ear = new Listener!()
    ear.lang = navigator.language || 'en-IN'
    ear.continuous = continuous
    ear.interimResults = true
    ear.onresult = e => {
      if (over) return
      stumbles = 0
      phrase = Array.from(e.results, r => r[0].transcript).join(' ')
      onWords(words())
    }
    ear.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') finish('blocked')
      else if (e.error !== 'no-speech' && e.error !== 'aborted') finish('failed')
    }
    ear.onend = () => {
      kept = words()
      phrase = ''
      if (over || stopping) return finish()
      stumbles = performance.now() - begun < 400 ? stumbles + 1 : 0
      if (stumbles > 3) return finish('failed')
      begin()
    }
    begun = performance.now()
    try { ear.start() } catch { finish('failed') }
  }
  begin()
  return {
    /** Stop recording and keep the words. The last few may still be on their way. */
    stop() {
      stopping = true
      ear.stop()
      setTimeout(() => finish(), 1200)
    },
    /** Stop at once and ignore anything still on its way. */
    drop() {
      over = true
      ear.abort()
    },
  }
}

const favourites = [/Google UK English Male/, /Natural.*(India|United Kingdom|United States)/, /Rishi/, /Samantha/, /Google US English/, /Daniel/]
function pick(lang: string) {
  const all = speechSynthesis.getVoices()
  if (!lang.startsWith('en')) return all.find(v => v.lang.replace('_', '-').startsWith(lang))
  const english = all.filter(v => /^en/i.test(v.lang))
  for (const f of favourites) { const hit = english.find(v => f.test(v.name)); if (hit) return hit }
  return english.find(v => v.default) ?? english[0]
}
// Chrome fills this list in the background, so ask early.
if (canSpeak) speechSynthesis.getVoices()

const language = (text: string) => (/[\u0B80-\u0BFF]/.test(text) ? 'ta' : /[\u0900-\u097F]/.test(text) ? 'hi' : /[\u0600-\u06FF]/.test(text) ? 'ar' : 'en')

/** iPhones only let a page speak if its first words come straight from a tap. */
export function warmUp() {
  if (canSpeak && !speechSynthesis.speaking) speechSynthesis.speak(new SpeechSynthesisUtterance(''))
}

/** Speaks a reply sentence by sentence while it is still being written. */
export function speaker(onTalking: (talking: boolean) => void, onDone: () => void) {
  let read = 0
  let waiting = 0
  let complete = false
  let stopped = false
  // Held here because some browsers forget an utterance nobody points at, and then never say it ended.
  const held = new Set<SpeechSynthesisUtterance>()

  const settle = () => { if (!stopped && complete && !waiting) { stopped = true; onTalking(false); onDone() } }
  const say = (sentence: string) => {
    const spoken = sentence.replace(/https?:\/\//g, '').replace(/innestolabs/gi, 'innesto labs').trim()
    if (!spoken) return
    const u = new SpeechSynthesisUtterance(spoken)
    const lang = language(spoken)
    const voice = pick(lang)
    if (voice) u.voice = voice
    u.lang = voice?.lang ?? lang
    u.pitch = 1.22
    u.rate = 1.04
    waiting++
    held.add(u)
    u.onstart = () => { if (!stopped) onTalking(true) }
    const next = () => {
      if (!held.delete(u)) return
      waiting--
      if (!stopped) { onTalking(false); settle() }
    }
    u.onend = next
    u.onerror = next
    speechSynthesis.speak(u)
  }
  return {
    feed(text: string, final: boolean) {
      if (stopped) return
      const rest = text.slice(read)
      // A sentence ends at its mark plus a space, so "innestolabs.com" stays in one piece.
      const cut = final ? rest.length : Math.max(...['. ', '! ', '? '].map(m => rest.lastIndexOf(m))) + 1
      if (cut > 0) { say(rest.slice(0, cut)); read += cut }
      if (final) { complete = true; settle() }
    },
    stop() {
      stopped = true
      held.clear()
      speechSynthesis.cancel()
      onTalking(false)
    },
  }
}
