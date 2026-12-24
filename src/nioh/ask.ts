import { answer, type Reply } from './answers'
import { actions, type Action } from './facts'

export type Turn = { role: 'user' | 'assistant'; text: string; actions?: Action[] }

/** Splits a reply from the button tags at its end, including one that is only half written. */
export function readReply(raw: string): Reply {
  const tags = [...raw.matchAll(/\[\[(\w+)\]\]/g)].map(m => m[1]).filter((t): t is Action => t in actions)
  return {
    text: raw.replace(/\s*\[\[?\w*\]?\]?\s*/g, ' ').replace(/\s*[\u2014]\s*/g, ', ').trim(),
    actions: [...new Set(tags)].slice(0, 2),
  }
}

/** Asks the server, passing the reply on as it is written. Falls back to Nioh's own answers if it can't be reached. */
export async function ask(turns: Turn[], onText: (text: string) => void, signal: AbortSignal): Promise<Reply> {
  const asked = turns.filter(t => t.role === 'user').map(t => t.text)
  const own = () => answer(asked[asked.length - 1], asked.slice(0, -1))
  let raw = ''
  try {
    const res = await fetch('/api/nioh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ turns: turns.map(({ role, text }) => ({ role, text })) }),
      signal,
    })
    if (res.status === 429) return { text: 'Slow down, I only have four legs. Give me a minute and ask again.' }
    // Anything but plain text is the site itself answering, not Nioh.
    if (!res.ok || !res.body || !res.headers.get('content-type')?.startsWith('text/plain')) return own()
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      raw += decoder.decode(value, { stream: true })
      onText(readReply(raw).text)
    }
  } catch (error) {
    if (signal.aborted) throw error
  }
  const reply = readReply(raw)
  return reply.text ? reply : own()
}
