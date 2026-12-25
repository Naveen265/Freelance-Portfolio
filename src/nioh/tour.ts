import { view } from '../gl/view'
import { calm } from '../motion'

type Line = { say: string; brief: string; link: string; ask: string }
/**
 * What Nioh says in each part of the page, one line after the other, and the question each link asks.
 * Everything here is also in facts.ts. `say` has room for three lines, `brief` for one: the bubble never changes size.
 */
export const tour = {
  top: [
    { say: 'I’m Nioh, Naveen’s AI dog. Naveen has 3.5 years in and has led frontend engineers.', brief: 'I’m Nioh, Naveen’s dog and AI.', link: 'Know more about Naveen', ask: 'Who is Naveen?' },
    { say: 'Naveen helped modernise an app that about a million people use.', brief: 'Worked on a million-user app.', link: 'What has Naveen built?', ask: 'What has Naveen built?' },
    { say: 'Naveen founded innestolabs, a startup studio, in 2026.', brief: 'Naveen founded innestolabs.', link: 'What does innestolabs do?', ask: 'What is innestolabs?' },
  ],
  about: [
    { say: 'You approve every screen before Naveen writes any code.', brief: 'You approve every screen.', link: 'How does a project go?', ask: 'How does a project work?' },
    { say: 'Naveen works from Chennai with clients in India, the US and the UK.', brief: 'Clients in India, US and UK.', link: 'Where does Naveen work?', ask: 'Where is Naveen based?' },
    { say: 'Naveen is open to client projects, and to full-time roles too.', brief: 'Open to projects and jobs.', link: 'Is Naveen free to start?', ask: 'Is Naveen open to full-time roles?' },
  ],
  stack: [
    { say: 'At Zeb, Naveen owned the React and TypeScript architecture.', brief: 'React and TypeScript first.', link: 'What is Naveen best at?', ask: 'What is Naveen good at?' },
    { say: 'At Avasoft, Naveen built the Node.js APIs behind the reports.', brief: 'Builds the server side too.', link: 'Does Naveen do backend?', ask: 'Does Naveen do backend?' },
    { say: 'Naveen works with AI every day, and still decides what ships.', brief: 'Works with AI every day.', link: 'Can Naveen build AI for me?', ask: 'Can Naveen build AI for me?' },
  ],
  studio: [
    { say: 'innestolabs is Naveen’s own studio, a registered MSME in India.', brief: 'Naveen’s own studio.', link: 'What does innestolabs do?', ask: 'What is innestolabs?' },
    { say: 'Naveen scopes the work, writes the code and talks to the client.', brief: 'You talk to the engineer.', link: 'Who does the work?', ask: 'Who will do the work?' },
    { say: 'If a cheaper tool solves your problem, Naveen says so on the first call.', brief: 'Honest on the first call.', link: 'What is a no from Naveen?', ask: 'What do you say no to?' },
  ],
  work: [
    { say: 'Naveen took Empire’s website from scope and price to launch.', brief: 'Empire’s website is live.', link: 'Will mine get finished?', ask: 'How do I know my website gets finished?' },
    { say: 'SiteLedger is a product Naveen’s studio is building for construction sites.', brief: 'SiteLedger is our own product.', link: 'What is SiteLedger?', ask: 'What is SiteLedger?' },
    { say: 'Zetory has 37 pages and scores 100 for accessibility.', brief: 'Zetory: 100 for accessibility.', link: 'What is Zetory?', ask: 'What is Zetory?' },
  ],
  career: [
    { say: 'Avasoft first, then Zeb, and now innestolabs.', brief: 'Avasoft, Zeb, innestolabs.', link: 'Ask about the experience', ask: 'How much experience does Naveen have?' },
    { say: 'At Avasoft, Naveen helped cut 200,000 lines of React to 50,000.', brief: '200,000 lines down to 50,000.', link: 'What happened at Avasoft?', ask: 'What did Naveen do at Avasoft?' },
    { say: 'At Zeb, live updates made operations 25% more efficient.', brief: '25% more efficient at Zeb.', link: 'What happened at Zeb?', ask: 'What did Naveen do at Zeb?' },
  ],
  contact: [
    { say: 'Not sure what to write yet? Ask me first.', brief: 'Not sure what to write?', link: 'What does a website cost?', ask: 'How much does a website cost?' },
    { say: 'You can reach Naveen every day, 8:00 AM to 10:30 PM India time.', brief: 'Reachable every day.', link: 'How do we start?', ask: 'How do we start?' },
  ],
} satisfies Record<string, Line[]>
export type Stop = keyof typeof tour

/** The part of the page in the middle of the window. */
export function whereabouts(): Stop | undefined {
  const middle = innerHeight / 2
  const id = (Object.keys(tour) as Stop[]).find(k => {
    const r = k === 'stack' ? undefined : document.getElementById(k)?.getBoundingClientRect()
    return r && r.top <= middle && r.bottom > middle
  })
  // Not before the portrait has put itself together.
  if (id === 'top') return scrollY < innerHeight * 0.06 && (calm || view.build > 1.59) ? id : undefined
  if (id === 'about') return view.part > 0.5 ? (view.board > 0.9 ? 'stack' : undefined) : view.near > 0.05 || view.pull < 0.97 ? undefined : id
  return id
}
