import { Readable } from 'node:stream'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { readable } from './readable.ts'

/** Runs the Netlify function behind Nioh on the dev server too, so the chat works on localhost. */
const nioh = (): Plugin => ({
  name: 'nioh-api',
  configureServer(server) {
    const { ANTHROPIC_API_KEY } = loadEnv(server.config.mode, server.config.root, 'ANTHROPIC_')
    if (ANTHROPIC_API_KEY) process.env.ANTHROPIC_API_KEY ??= ANTHROPIC_API_KEY
    server.middlewares.use('/api/nioh', async (req, res) => {
      const { default: handler } = await server.ssrLoadModule('/netlify/functions/nioh.ts')
      const reply: Response = await handler(new Request(`http://${req.headers.host}/api/nioh`, {
        method: req.method,
        headers: { origin: req.headers.origin ?? '' },
        ...(req.method === 'POST' && { body: Readable.toWeb(req) as ReadableStream, duplex: 'half' }),
      } as RequestInit))
      res.writeHead(reply.status, Object.fromEntries(reply.headers))
      if (reply.body) Readable.fromWeb(reply.body as Parameters<typeof Readable.fromWeb>[0]).pipe(res)
      else res.end()
    })
  },
})

/** The 3D scene is drawn once, when the page loads, so an open tab has to reload to show a change to it. */
const redraw = (): Plugin => ({
  name: 'redraw-scene',
  handleHotUpdate({ file, server }) {
    if (!file.includes('/src/gl/')) return
    server.ws.send({ type: 'full-reload' })
    return []
  },
})

export default defineConfig({
  plugins: [react(), nioh(), readable(), redraw()],
})
