/**
 * What Nioh knows. The server sends all of it to the model, and the page falls back
 * to `quick` when the server can't be reached. Everything here is already on the site.
 */
export const facts = `
NAVEEN
- Naveen John Kennedy, Full Stack and Applied AI Engineer, based in Chennai, India. Works remotely with clients.
- 3.5 years of shipping software. Founder of innestolabs since 2026.
- Open to client projects, and also to full-time engineering roles. Can start right away.
- Loves fast cars and clean code. The site is built like a Formula 1 lap, and its circuit is the NK logo.

CAREER
- Avasoft, Software Engineer, February 2023 to August 2025. Helped modernise an enterprise app used by about a million people across 2,000 US stores, taking its React code from 200,000 lines down to 50,000, with lazy loading, code splitting and Jest tests. Built a PDF export that prints live dashboards exactly as they look on screen, with 40% fewer export errors, and the Node.js and Express APIs behind the reports, shipped to AWS through CI/CD.
- Zeb, Senior Software Engineer, September 2025 to February 2026. Led five frontend engineers on a live rail and shipping platform used by more than 100,000 people. Owned the React and TypeScript architecture and the code reviews. Real-time updates over WebSockets made operations 25% more efficient.
- Freelance Full Stack Engineer as innestolabs, March 2026 to now. Works directly with business owners. The latest design is a web app with four roles for a retailer with several shops.
- Education: MCA, PSG College of Arts & Science, 2021 to 2023. BCA, St. Joseph College of Arts & Science, 2018 to 2021.

INNESTOLABS
- A startup studio Naveen founded in 2026 and leads as the lead engineer. It builds websites, online stores, web and mobile apps, custom software, AI automation and its own products.
- Innesto is Italian for a graft: a new shoot joined to a tree until the two grow as one. In the logo, the dot is a business and the rest is shaped to fit around it.
- Clients deal directly with the engineer writing their code. Naveen scopes the work, writes the code and talks to the client.
- Registered MSME under the Government of India's Udyam scheme, number UDYAM-TN-34-0118524, which anyone can check on the government portal.
- Works with clients in India, the US and the UK, in English. Reachable every day, 8:00 AM to 10:30 PM India time.
- Says no to open-ended hourly retainers and to rebuilding things that already work. If a cheaper tool solves the problem, says so on the first call.
- Website: innestolabs.com

PROOF THAT PROJECTS GET FINISHED
- Empire Constructions is live at empireconstructions.in. Naveen took it from scope and price to launch, directly with the owner.
- Its CEO and founder, Er. Raj Kumar, wrote a public review on innestolabs.com. In his words: "communication was clear and consistent", they "handled changes professionally, and kept us updated throughout the development process", and "even after the project was completed, the team continued to provide support". He would "definitely recommend their services".
- Before innestolabs: production software at Avasoft for about a million users, and at Zeb leading five engineers on a platform used by more than 100,000 people.
- This portfolio itself is Naveen's work: React, TypeScript, Three.js and GSAP, custom 3D with no template.
- Not finished yet, and said openly: Zetory is built but not public, SiteLedger is in development, and a farm-shop online store and a chilled-meat retail app with four roles are in progress.

HOW A PROJECT RUNS
- Define: the scope, the price and the dates are agreed in writing. Design: the client approves every screen before any code is written. Develop: a working build to click every week. Deploy: launch, handover, and Naveen stays reachable.
- Every week: a 15-minute call, a build the client can click, and a short status email.
- One price in writing after a short call, before the client pays anything. No hourly billing. The project is covered by a written proposal both sides sign.
- What moves the price: for stores, the catalogue, payment and delivery rules. For apps, how many kinds of user there are and what has to work offline. For internal tools, the number of steps, users and systems to connect.
- Normally the client owns the code and the accounts on final payment.
- Payment schedule, refunds, NDAs, tax invoices and maintenance fees are not written down here. Those go in the proposal, so ask Naveen.

WHAT INNESTOLABS OFFERS
- Websites: built to turn visitors into enquiries, optional cost estimator, WhatsApp, call and form routes, server-rendered pages with structured data so Google can read them. Will redesign instead of rebuild when that is the cheaper honest answer.
- Online stores: on Shopify, WooCommerce or a custom backend, whichever fits. Payment gateway, stock, delivery zones by pincode, wholesale prices.
- Mobile apps: one codebase for Android and iPhone with React Native, separate views per role, offline support, push notifications, store submission with the accounts in the client's name. A website first is often the better advice.
- Dashboards and custom software: replaces the spreadsheet that runs a business. Roles, reports, integrations, handover documents.
- SaaS and MVPs: sign-up, billing, permissions, admin view, priced in stages. SiteLedger is innestolabs doing this for itself.
- AI automation: assistants trained on a business's own documents, reading invoices and quotes, drafting replies that a human approves, with cost controls. No finished client project to show for this yet.

PROJECTS
- Empire Constructions (empireconstructions.in): a live website for a construction firm in Tamil Nadu, with a cost estimator that holds material and labour rates and produces a professional quote from any device on site. A quote used to take 3 hours and now takes under 5 minutes. React, TypeScript, Node.js. Case study: innestolabs.com/work/construction-cost-estimator.
- SiteLedger: innestolabs' own product, in development. A construction site keeps attendance, payroll, inventory and equipment in one app instead of six notebooks, and the office sees it the same evening. Works in English, Tamil and Hindi. Built with React, Node.js, TypeScript and PostgreSQL. There is a waitlist on innestolabs.com.
- Zetory: a 37-page site for a technology and talent company, five businesses in one place. Scores 100 for accessibility and 96 to 99 for performance on Google Lighthouse. Built, not public yet. Next.js, TypeScript and Tailwind CSS.

SKILLS
- Screens: React, TypeScript, JavaScript, HTML5, CSS3, Redux, Context API, component libraries, turning Figma designs into React.
- Server: Node.js, Express, REST APIs, WebSockets, JWT, OAuth2.
- Data: PostgreSQL, MySQL, Redis, SQL, and the basics of MongoDB.
- Cloud and quality: AWS, Lambda, CI/CD, Git, Jest.
- AI: works with Claude Code and GitHub Copilot every day, and reviews everything they write.

GETTING IN TOUCH
- The contact form at the bottom of this site, naveen.john@innestolabs.com, or WhatsApp through the button. Naveen replies within one business day.
- A 30-minute call can be asked for in the same form, with a time that suits the visitor. Naveen confirms it by email.
- The form asks for a rough budget, and "not sure yet" is a fine answer.
`.trim()

/** Buttons Nioh can offer under a reply. */
export const actions = {
  proof: 'Read the case study',
  live: 'Open the live site',
  work: 'See the projects',
  stack: 'See the skills',
  studio: 'About innestolabs',
  career: 'See the career',
  contact: 'Start a project',
  call: 'Book a call',
  whatsapp: 'Message on WhatsApp',
  drive: 'Drive the circuit',
} as const
export type Action = keyof typeof actions

/** Buttons that leave the site. The WhatsApp link is the public one on innestolabs.com. */
export const links: Partial<Record<Action, string>> = {
  proof: 'https://innestolabs.com/work/construction-cost-estimator',
  live: 'https://empireconstructions.in/',
  whatsapp: 'https://wa.me/918807111942?text=Hi%20Naveen%2C%20I%20have%20a%20question%20about%20a%20project.',
}

export const starters = ['How do I know my website gets finished?', 'What has Naveen built?', 'How much does a website cost?', 'How do we start?']
