import type { Plugin } from 'vite'
import { facts } from './src/nioh/facts.ts'

/**
 * Many AI crawlers never run JavaScript, so without this they would see an empty page.
 * At build time the facts Nioh answers from become plain HTML inside the page, /llms.txt,
 * /llms-full.txt and /sitemap.xml, so there is one place to edit and nothing drifts.
 */
const SITE = 'https://naveenkennedy.dev/'
const EMAIL = 'naveen.john@innestolabs.com'
const SUMMARY = 'Naveen John Kennedy is a Full Stack and Applied AI Engineer in Chennai, India, and the founder of innestolabs, a startup studio that builds websites, online stores, web and mobile apps and its own products. Works remotely with clients in India, the US and the UK.'

const sections = facts.split('\n\n').map(block => {
  const [title, ...lines] = block.split('\n')
  const name = title === 'NAVEEN' ? 'About Naveen'
    : title[0] + title.slice(1).toLowerCase()
  return { name: name === 'Innestolabs' ? 'innestolabs' : name, items: lines.map(l => l.replace(/^- /, '')) }
})

const llms = `# Naveen John Kennedy

> ${SUMMARY}

- Hire for: React, TypeScript and Node.js work, from a single website to a full web or mobile app. Also open to full-time engineering roles.
- Contact: ${EMAIL}, or the form at ${SITE}#contact, where you can also ask for a 30-minute call.
- The site is an interactive page that needs JavaScript. The same information is in plain text in llms-full.txt.

## Start here

- [Everything in plain text](${SITE}llms-full.txt): career, projects, skills, how a project runs, proof and contact
- [Portfolio](${SITE}): the interactive site
- [innestolabs](https://innestolabs.com/): the studio Naveen founded in 2026 and leads

## Work

- [Empire Constructions, live site](https://empireconstructions.in/): a construction firm's website with a cost estimator. A quote used to take 3 hours and now takes under 5 minutes
- [Empire Constructions, case study](https://innestolabs.com/work/construction-cost-estimator): how the estimator was scoped, built and launched

## Optional

- [GitHub](https://github.com/Naveen265): code
- [LinkedIn](https://www.linkedin.com/in/naveen-j-322b86210/): career history
`

const full = `# Naveen John Kennedy

> ${SUMMARY}

Website: ${SITE}
Email: ${EMAIL}

${sections.map(s => `## ${s.name}\n\n${s.items.map(i => `- ${i}`).join('\n')}`).join('\n\n')}
`

const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE}</loc>
    <lastmod>${new Date().toISOString().slice(0, 10)}</lastmod>
  </url>
</urlset>
`

const safe = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const html = `<main class="plain">
      <h1>Naveen John Kennedy</h1>
      <p>${safe(SUMMARY)}</p>
      <p>Email <a href="mailto:${EMAIL}">${EMAIL}</a>, or see <a href="https://innestolabs.com/">innestolabs.com</a>, <a href="https://empireconstructions.in/">empireconstructions.in</a>, <a href="https://www.linkedin.com/in/naveen-j-322b86210/">LinkedIn</a> and <a href="https://github.com/Naveen265">GitHub</a>.</p>
${sections.map(s => `      <h2>${safe(s.name)}</h2>\n      <ul>\n${s.items.map(i => `        <li>${safe(i)}</li>`).join('\n')}\n      </ul>`).join('\n')}
    </main>`

export const readable = (): Plugin => {
  const files: Record<string, () => string> = { 'llms.txt': () => llms, 'llms-full.txt': () => full, 'sitemap.xml': sitemap }
  return {
    name: 'readable',
    transformIndexHtml: { order: 'pre', handler: page => page.replace('<!--readable-->', () => html) },
    configureServer(server) {
      for (const [name, text] of Object.entries(files)) {
        server.middlewares.use(`/${name}`, (_, res) => {
          res.setHeader('Content-Type', `${name.endsWith('xml') ? 'application/xml' : 'text/plain'}; charset=utf-8`)
          res.end(text())
        })
      }
    },
    generateBundle() {
      for (const [fileName, text] of Object.entries(files)) this.emitFile({ type: 'asset', fileName, source: text() })
    },
  }
}
