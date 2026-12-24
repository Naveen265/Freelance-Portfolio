/** Everything I work with, in the order one tap travels through it. Facts come from the resume. */
export type Chip = { name: string; what: string; /** Share of its row. */ w: number }
export type Zone = { tab: string; title: string; copy: string; rows: Chip[][] }

const chip = (name: string, w: number, what: string): Chip => ({ name, w, what })

export const zones: Zone[] = [
  {
    tab: 'Screens',
    title: 'The part you touch',
    copy: 'Every page, button and animation. At Zeb I led this side of a live platform that more than 100,000 people use.',
    rows: [
      [
        chip('React', 4.2, 'Builds the screens. I once helped take a React app from 200,000 lines down to 50,000.'),
        chip('TypeScript', 5.8, 'JavaScript that points out mistakes while I type. I owned the TypeScript architecture at Zeb.'),
      ],
      [
        chip('JavaScript', 4.6, 'The language every web browser speaks.'),
        chip('HTML5', 2.8, 'The structure of every web page.'),
        chip('CSS3', 2.6, 'How a page looks, moves and fits your phone.'),
      ],
      [
        chip('Redux', 4, 'Keeps every part of a big app agreeing on the same facts.'),
        chip('Context API', 6, 'React’s own way of sharing information between screens.'),
      ],
      [
        chip('Component libraries', 5.4, 'Build a button once, use it everywhere. I made a reusable set at Zeb.'),
        chip('Figma to React', 4.6, 'Turns a designer’s drawing into a screen that works.'),
      ],
    ],
  },
  {
    tab: 'Server',
    title: 'The part that answers',
    copy: 'Your tap is a question. This side checks who is asking, works out the answer and sends it back live.',
    rows: [
      [
        chip('Node.js', 5.2, 'Runs JavaScript on the server. I built APIs with it at Avasoft and use it for SiteLedger.'),
        chip('Express', 4.8, 'Takes each request that comes in and hands it to the right code.'),
      ],
      [
        chip('REST APIs', 4.7, 'The agreed way for apps to ask each other for things.'),
        chip('WebSockets', 5.3, 'Live updates without refreshing. Part of my work at Zeb that made operations 25% more efficient.'),
      ],
      [
        chip('JWT', 4, 'A signed pass that proves who you are.'),
        chip('OAuth2', 6, 'The standard behind buttons like “Sign in with Google”.'),
      ],
    ],
  },
  {
    tab: 'Data',
    title: 'The part that remembers',
    copy: 'Attendance, payroll, stock, orders. It has to be stored safely and found again the second someone asks.',
    rows: [
      [chip('PostgreSQL', 10, 'A database that keeps records in order. SiteLedger is built on it.')],
      [
        chip('MySQL', 5, 'Another proven database, for records that have to add up.'),
        chip('Redis', 5, 'Short-term memory, so common answers come back fast.'),
      ],
      [
        chip('MongoDB', 6, 'Stores flexible documents instead of tables. I know the basics.'),
        chip('SQL', 4, 'The language for asking a database questions.'),
      ],
    ],
  },
  {
    tab: 'Cloud',
    title: 'The part that keeps it running',
    copy: 'Tests catch my mistakes before you can. Then every new version is checked and put live automatically.',
    rows: [
      [
        chip('AWS', 5, 'Amazon’s cloud. The APIs I built at Avasoft were released here.'),
        chip('Lambda', 5, 'Code that wakes up, does one job and goes back to sleep.'),
      ],
      [
        chip('CI/CD', 3.8, 'Checks every change, then puts it live without manual steps.'),
        chip('Git', 2.8, 'The full history of every change, so nothing gets lost.'),
        chip('Jest', 3.4, 'Runs tests that catch a break before users do.'),
      ],
    ],
  },
  {
    tab: 'AI',
    title: 'The part that speeds me up',
    copy: 'I work with AI every day. It helps me move faster, and I still decide what ships.',
    rows: [
      [
        chip('Claude Code', 10, 'An AI that works inside my codebase with me. I review what it writes.'),
        chip('GitHub Copilot', 11, 'Suggests code as I type. I decide what stays.'),
      ],
    ],
  },
]

export const chips = zones.flatMap((zone, z) => zone.rows.flatMap((row, r) => row.map(c => ({ ...c, zone: z, lead: r === 0 }))))
