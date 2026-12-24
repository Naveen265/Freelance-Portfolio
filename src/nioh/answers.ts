import type { Action } from './facts'

/**
 * Nioh's own head, for when the AI behind it can't be reached. It finds what a question is about, answers with
 * something the visitor can check, and says so when it doesn't know. Same facts as facts.ts, and nothing beyond them.
 */
export type Reply = { text: string; actions?: Action[] }
type Topic = {
  /** Sure signs, two points each. A word counts if it starts with one of these. */
  words?: string
  /** Weak signs, one point each. */
  hints?: string
  /** A turn of phrase that settles it, five points. */
  phrase?: RegExp
  /** The phrase names exactly this subject, so it wins over the broader ones. */
  exact?: true
  say: string
  /** What to add when the visitor asks for more. */
  more?: string
  actions?: Action[]
}

const ASK = 'Ask me anything else, or put it to Naveen directly by email or WhatsApp.'

const topics: Record<string, Topic> = {
  trust: {
    phrase: /\b(how (can|do|would|will|could) (i|we) (know|trust|believe|be (sure|certain))|(can|could|will|would) (he|she|they|naveen|you|u) (really|actually|even|truly)|(can|could|will|would|does|is) (he|she|they|naveen|you|u|it)\b.{0,24}\b(finish|deliver|complete|handle|manage|capable|reliable|able to (do|build|make|finish))|good enough|(take|steal|lose|waste).{0,16}(my |our )?(money|time)|(done|did) (this|it|that) before|(work|safe) with a freelancer|any (proof|evidence)|is (he|naveen|this|it) (legit|real|genuine|good|safe))/i,
    words: 'trust finish deliver complet proof prove evidence reliab confiden genuine legit scam fake fraud abandon disappear ghost halfway capab depend',
    hints: 'sure know website project believe doubt risk worry',
    say: `Fair question, so here is something you can check. Empire Constructions is live at empireconstructions.in, taken from scope to launch with its owner, and it cut a 3-hour quote to under 5 minutes. The founder, Er. Raj Kumar, wrote that the team “kept us updated throughout” and still helped after it was done. For yours, the scope, price and dates are agreed in writing and you click a working build every week, so you never have to take it on faith. ${ASK}`,
    more: 'There is a longer record too. At Avasoft, Naveen worked on an app used by about a million people and helped cut its code from 200,000 lines to 50,000. At Zeb, Naveen led five engineers on a live platform with more than 100,000 users. And innestolabs is a registered MSME, so you can look it up on the government portal.',
    actions: ['proof', 'whatsapp'],
  },
  unhappy: {
    exact: true,
    phrase: /\b(what if|if) .{0,40}(don.?t like|not happy|unhappy|goes? wrong|fail|late|delay|disappear|stop)|money back/i,
    words: 'refund guarant warranty dissatisf',
    hints: 'happy like wrong late',
    say: 'It is set up so problems show early. You approve every screen before any code is written, and you click a working build every week. The scope, price and dates are in a proposal you both sign. I don’t have a refund rule written down, so ask Naveen to put what you need in that proposal before you start.',
    actions: ['whatsapp', 'proof'],
  },
  reviews: {
    exact: true,
    words: 'review testimonial feedback reference rating recommend satisf',
    phrase: /what (do|did|have) (the |your |his |past |previous )*(client|customer)s? (say|said|think)/i,
    hints: 'client customer say',
    say: 'Er. Raj Kumar, founder of Empire Constructions, wrote that communication was “clear and consistent”, that changes were handled “professionally”, and that he would “definitely recommend their services”. He also said support carried on after the project was finished. The full review is in the case study.',
    more: 'He called the cost estimator “practical for our day-to-day business”. You can open the live site and try it yourself.',
    actions: ['proof', 'live'],
  },
  price: {
    phrase: /how much|what.{0,12}(cost|charge|price)|\brates?\b/i,
    words: 'price pricing cost charge budget quote quotation expensive cheap afford fees rupee dollar lakh estimate discount',
    hints: 'website app money pay project',
    say: 'There is no price list, because no two projects are the same size. After a short call you get one figure in writing, before you pay anything, and no hourly billing. What moves it is how much there is to build: the number of pages or kinds of user, payments, and what it has to connect to. Send a few lines and a rough budget and Naveen replies within one business day.',
    more: 'If a cheaper tool would solve your problem, Naveen says so on the first call. A redesign is suggested over a rebuild when that is enough. And “not sure yet” is a fine answer for the budget.',
    actions: ['contact', 'whatsapp'],
  },
  payment: {
    exact: true,
    phrase: /how (do|can|should|will) (i|we) pay|\b(pay|payment)s? (terms|schedule|plan|upfront|first|before|after|in parts)|\b(advance|instal?ments?|milestones?|deposit|upfront|emi|contracts?|agreement|proposal|invoices?|gst)\b/i,
    say: 'You see one price in writing before you pay anything, in a proposal both sides sign. I don’t have the payment steps or tax details written down, so ask Naveen for those. They belong in that proposal.',
    actions: ['whatsapp', 'contact'],
  },
  time: {
    exact: true,
    phrase: /how (long|soon|fast|quick|many (days|weeks|months))|when (can|will|could)|by (next|this) (week|month)/i,
    words: 'timeline deadline duration urgent asap weeks months turnaround',
    hints: 'time days ready finish',
    say: 'The dates are agreed in writing with the scope, before work starts, so you know them up front. I won’t guess a number for something I haven’t seen. While it is being built you get a 15-minute call, a build to click and a short status email every week. Naveen can start right away.',
    actions: ['contact', 'whatsapp'],
  },
  process: {
    phrase: /how (do|does|will|would) (you|he|they|naveen|it|we|this|the process|a project).{0,14}(work|run|go|happen)|what happens (next|after|when|if)|next steps?/i,
    words: 'process workflow method agile stages phases steps',
    hints: 'work project together',
    say: 'Four steps. Define: scope, price and dates in writing. Design: you approve every screen before any code. Develop: a working build to click every week. Deploy: launch, handover, and Naveen stays reachable. Each week there is a 15-minute call and a short status email.',
    more: 'You talk to the person writing the code the whole way through, so nothing gets lost between a sales team and a developer.',
    actions: ['contact', 'proof'],
  },
  updates: {
    phrase: /(keep|kept) (me|us) (updated|posted|informed)|in the loop/i,
    words: 'communicat update progress respons reply responsive',
    say: 'Every week you get a 15-minute call, a build you can click and a short status email. Empire’s founder wrote that communication was “clear and consistent” and that they were kept updated throughout. Messages get a reply within one business day.',
    actions: ['proof', 'whatsapp'],
  },
  changes: {
    exact: true,
    words: 'revision revis iteration modif tweak',
    phrase: /\b(change|edit|adjust)(s|ing)?\b.{0,30}(later|after|during|mind|design|things?|request)|can i (change|edit|update)/i,
    say: 'Yes. You approve each screen before it is coded and see a new build every week, so changes come up early, when they are cheap. Empire’s founder wrote that changes were handled “professionally”. If something grows the scope, the new price goes in writing first.',
    actions: ['proof', 'contact'],
  },
  support: {
    exact: true,
    phrase: /after (the )?(launch|delivery|handover|project|it.?s (done|live|finished)|completion)|(bug|issue|problem|break|crash|down).{0,20}(later|after|fix)/i,
    words: 'support mainten maintain aftercare upkeep',
    say: 'Launch isn’t the end. Naveen hands it over and stays reachable, and Empire’s founder wrote that “even after the project was completed, the team continued to provide support”. Long-term maintenance and what it costs would be agreed in your proposal.',
    actions: ['proof', 'whatsapp'],
  },
  ownership: {
    exact: true,
    phrase: /who (owns|will own|keeps)|(own|get|have|keep) the (code|source|files|rights)|source code|lock(ed)?[- ]?in|copyright|intellectual/i,
    words: 'ownership handover',
    say: 'You do. In the normal case the code and the accounts are yours on final payment, with handover documents so you aren’t locked in. For apps, the store accounts are in your name from the start.',
    actions: ['contact', 'whatsapp'],
  },
  redesign: {
    exact: true,
    phrase: /(existing|current|old|already have).{0,20}(website|site|app|page|store)|(website|site) is (old|slow|outdated|ugly)/i,
    words: 'redesign revamp rebuild refresh migrat moderni improve upgrade',
    say: 'Yes, and you get an honest answer on whether you need a rebuild at all. If the platform can carry what you want, a redesign is cheaper and that is the advice. Naveen has done the hard version too: at Avasoft, helping modernise an app used by about a million people, from 200,000 lines of code down to 50,000.',
    actions: ['career', 'contact'],
  },
  seo: {
    exact: true,
    phrase: /(show|rank|appear|found|find me).{0,14}(google|search)|google (rank|search)/i,
    words: 'seo rank google search traffic visib leads enquir convers',
    say: 'Sites are built so Google can read them: real HTML pages, structured data, a sitemap, and fast loading on phones. That is the technical half. Your Google Business Profile, reviews and local listings are the other half, and nobody honest promises first place. The part Naveen can show is Empire’s estimator, which turns visitors into enquiries.',
    actions: ['proof', 'contact'],
  },
  speed: {
    phrase: /(load|loading|page|site|website).{0,12}(speed|fast|slow|quick)/i,
    words: 'performance lighthouse optimi lazy',
    hints: 'fast speed slow',
    say: 'Speed is measured, not promised. Zetory, 37 pages, scores 96 to 99 for performance on Google Lighthouse. At Avasoft, Naveen used lazy loading and code splitting to speed up an app used by about a million people.',
    actions: ['work', 'career'],
  },
  responsive: {
    exact: true,
    phrase: /(work|look|open|fit)s?.{0,14}(on|in) (a |my |the )?(phone|mobile|tablet|iphone|android)|mobile[- ]?(friendly|first|version)/i,
    words: 'responsive',
    say: 'Yes. Sites are built for phones first. Empire’s team makes quotes from any device on a building site, and you can test this page on your own phone right now.',
    actions: ['live', 'work'],
  },
  accessible: {
    words: 'accessib wcag disab screenreader blind',
    say: 'Yes, and it is measured. The Zetory build scores 100 for accessibility on Google Lighthouse. This site also works by keyboard and has a still version for people who ask for less motion.',
    actions: ['work'],
  },
  security: {
    exact: true,
    phrase: /(data|details|information|files?).{0,16}(safe|secure|private|leak)|\bnda\b|(safe|secure).{0,12}data/i,
    words: 'security secur privacy hack encrypt confidential nda gdpr login authent permission',
    hints: 'data safe',
    say: 'Logins, roles and permissions are part of the build: JWT and OAuth2 are on the skills board, and in SiteLedger each company’s data is kept apart. Your data stays in your own systems. I don’t have an NDA written down here, so ask Naveen for one if you need it.',
    actions: ['stack', 'whatsapp'],
  },
  hosting: {
    words: 'hosting host domain server deploy ssl cloud',
    say: 'Launch is part of the job, and the accounts are normally yours. Naveen has shipped to AWS with automatic checks on every release. Which host and what it costs per month depends on the project, so that goes in the quote.',
    actions: ['stack', 'contact'],
  },
  website: {
    phrase: /(build|make|create|develop|design|need|want|do)\b.{0,30}\b(web ?sites?|web ?pages?|landing pages?|portfolio|blog|site)\b/i,
    words: 'website webpage landing brochure',
    say: 'Yes, that is the main thing. Empire Constructions is live and you can open it now: a full site with a cost estimator that brings in enquiries. Zetory is 37 pages scoring 100 for accessibility. And this page is Naveen’s own work, 3D included, no template. Tell me what yours is for and I can say what is closest.',
    more: 'A site from innestolabs is built around one job: turning a visitor into an enquiry. That means WhatsApp, call and form routes on every page, and pages Google can read.',
    actions: ['live', 'contact'],
  },
  store: {
    phrase: /online (store|shop)|sell(ing)? (online|products)|shopping cart/i,
    words: 'ecommerce e-commerce shopify woocommerce store shop catalogue checkout cart razorpay stripe',
    say: 'Yes. Stores are built on Shopify, WooCommerce or a custom backend, whichever fits, with payments, stock and delivery zones. To be straight with you, a farm-shop store is in progress, so there is no finished one to show yet. The finished proof of the same skills is Empire’s live site and its pricing tool.',
    more: 'Shopify is often the sensible base because its checkout already handles payments and tax. A custom store earns its place when your delivery areas or pricing rules won’t bend to a platform.',
    actions: ['live', 'whatsapp'],
  },
  mobile: {
    phrase: /(mobile|phone|android|ios|iphone|native|delivery|booking) apps?\b|app store|play store/i,
    words: 'android ios iphone pwa app apps',
    hints: 'mobile',
    say: 'Yes, one codebase for Android and iPhone, with separate views for customers, staff and owners. Honestly, the retail app with four roles is still in development, so I can’t point you to a finished one. SiteLedger already works on any phone on a building site. If a website would do the job for less, Naveen will tell you.',
    more: 'An app earns its cost when people use it several times a week or it has to work with a weak signal. If you mainly need to be found and contacted, start with a website.',
    actions: ['work', 'whatsapp'],
  },
  software: {
    phrase: /(custom|internal|business|management) (software|tool|system|app)|web ?apps?\b|admin panel/i,
    words: 'dashboard software crm erp inventory payroll attendance spreadsheet excel billing portal booking automation tool system',
    say: 'Yes, and this is the best-proven part. Empire’s quote took 3 hours of phone calls, and the tool Naveen built does it in under 5 minutes. At Zeb it was a live rail and shipping platform, where real-time updates made operations 25% more efficient. SiteLedger does attendance, payroll and inventory in one app.',
    more: 'It starts with mapping how you really work. If a ready-made product fits, the advice is to buy that instead.',
    actions: ['proof', 'contact'],
  },
  saas: {
    words: 'saas mvp startup subscription prototype founder product',
    phrase: /\b(idea|start-?up)\b.{0,30}(build|app|product|launch)|build (my|an?) (idea|product|mvp)/i,
    say: 'Yes, and innestolabs does it for itself. SiteLedger is its own product, with React, Node.js and PostgreSQL. For you it would be priced in stages: a first version small enough to ship and complete enough to charge for, then the next stage once real people use it.',
    actions: ['work', 'contact'],
  },
  ai: {
    phrase: /\b(ai|a\.i\.|gpt|llms?|openai|chat ?bots?|machine learning|artificial intelligence)\b/i,
    words: 'chatbot automat claude copilot',
    say: 'Yes. innestolabs offers assistants trained on your own documents, reading invoices and quotes, and drafting replies that a person approves. You are talking to one example: Naveen built me. There is no finished client AI project to show yet, and I would rather say so. Naveen also works with Claude Code and GitHub Copilot daily and reviews all of it.',
    more: 'The usual start is your single most repetitive task. It gets automated first, and the next one only once that is saving you hours.',
    actions: ['whatsapp', 'stack'],
  },
  industry: {
    phrase: /(experience|worked|expertise) (in|with) (?!react|node|type|java|aws|next)\w+/i,
    words: 'fintech bank finance insurance healthcare restaurant hotel clinic hospital doctor school college gym salon travel realestate interior jewel fashion logistic farm bakery cafe wedding photograph lawyer church ngo factory manufactur',
    say: 'I don’t see a finished project in that exact field, so I won’t pretend. What carries over is the work itself: learning how a business runs, then building for it. Empire was a construction firm quoting by phone, and now quotes in under 5 minutes. Tell Naveen how yours runs and you will hear honestly if it is a fit.',
    actions: ['proof', 'whatsapp'],
  },
  scale: {
    exact: true,
    phrase: /(large|big|huge|enterprise|complex|high).{0,12}(project|scale|traffic|company|app|users?|system)|handle.{0,16}users|million/i,
    words: 'scal enterprise complex traffic',
    say: 'Yes, that is where Naveen comes from. At Avasoft it was an app for about a million people across 2,000 US stores. At Zeb it was leading five frontend engineers on a rail and shipping platform with more than 100,000 users, owning its React and TypeScript architecture.',
    actions: ['career', 'stack'],
  },
  team: {
    exact: true,
    phrase: /\b(alone|solo|by (him|her|them)sel(f|ves)|how many (people|developers|engineers|employees)|team size|who (will|would|does|is going to) (do|build|work|code|write)|one (man|person))\b/i,
    words: 'freelancer agency outsourc subcontract team employee',
    say: 'You deal with the person writing your code. Naveen scopes the work, builds it and answers you, so nothing gets lost in between. Naveen has also led a team of five engineers at Zeb. I don’t have a headcount to quote, so ask if your project needs more hands.',
    actions: ['career', 'whatsapp'],
  },
  why: {
    exact: true,
    phrase: /why (should|would|do|must) (i|we)|why (naveen|him|you|innestolabs|choose|hire|not)|better than|(instead of|versus|vs\.?) (an?|the|wix|other)|different from|what makes|over (other|another)|stand out|compare/i,
    words: 'unique strength advantage differ',
    say: 'Three things you can check. You talk to the engineer who builds it, not a salesperson. The price and dates are fixed in writing before you start. And there is real use behind it: a live client site that cut quoting from 3 hours to 5 minutes, and years on products used by up to a million people.',
    actions: ['proof', 'whatsapp'],
  },
  limits: {
    exact: true,
    phrase: /(can.?t|cannot|not|never|unable|won.?t).{0,16}(do|build|offer|good at)|weak(ness|nesses)?|say no|downsides?|drawbacks?|\bfail(ed|ures?)?\b/i,
    words: 'weakness limitation',
    say: 'Straight answer: Naveen says no to open-ended hourly work and to rebuilding things that already work. innestolabs started in 2026, so the list of finished client projects is short. One is live, others are in progress. The depth comes from the years at Avasoft and Zeb before it.',
    actions: ['work', 'career'],
  },
  where: {
    phrase: /where (is|are|do|does)|which (city|country)|time ?zones?|work(ing)? (hours|remotely)|(from|in) (the )?(us|usa|uk|uae|dubai|america|europe|london|canada|australia|india)\b/i,
    words: 'location located based remote chennai india timezone overseas abroad international language english tamil hindi',
    say: 'Naveen is in Chennai, India, and works remotely, in English, with clients in India, the US and the UK. innestolabs is reachable every day from 8:00 AM to 10:30 PM India time. The Avasoft app ran in 2,000 US stores, so working across time zones is nothing new.',
    actions: ['whatsapp', 'call'],
  },
  registered: {
    words: 'register licen msme udyam legal incorporat',
    phrase: /(real|registered|actual|proper) (company|business|firm)/i,
    say: 'Yes. innestolabs is a registered MSME under the Government of India’s Udyam scheme, number UDYAM-TN-34-0118524. You can look that up on the government portal yourself. It was founded in 2026 by Naveen.',
    actions: ['studio', 'whatsapp'],
  },
  contact: {
    phrase: /(get|be) in touch|talk to (naveen|him|a human|someone|a person)|reach (out|naveen|him|you)|(phone|mobile|whatsapp|contact) (number|details?)/i,
    words: 'contact email mail whatsapp phone number reach message linkedin',
    say: 'Message Naveen on WhatsApp with the button here, write to naveen.john@innestolabs.com, or use the form at the bottom of this page. You will hear back within one business day.',
    actions: ['whatsapp', 'contact'],
  },
  call: {
    phrase: /(book|schedule|arrange|have|get on) (a |an )?(call|meeting|demo|consultation)|video call|\bmeet(ing)?\b/i,
    words: 'appointment consultation zoom calendar',
    say: 'You can ask for a 30-minute call. Pick a time that suits you in the form and Naveen confirms it by email. A sentence about your project beforehand makes it more useful.',
    actions: ['call', 'whatsapp'],
  },
  start: {
    phrase: /how (do|can|should) (i|we) (start|begin|hire|work with|proceed)|get started|start (a|my|the|our) project|i (want|would like|need) to (hire|start|work)|\bhire\b/i,
    words: 'hire begin',
    hints: 'start project',
    say: 'Send a sentence or two about what you need, through the form or on WhatsApp. Naveen replies within one business day, you have a short call, and then you get the scope, the price and the dates in writing. You only pay once you have agreed to that.',
    actions: ['contact', 'whatsapp'],
  },
  job: {
    exact: true,
    phrase: /full[- ]?time|notice period|open to (work|roles|jobs|offers)|(recruit|hiring) |join (our|us|my)|job (offer|role|opening)|interview/i,
    words: 'recruiter vacancy employ relocat',
    say: 'Yes, Naveen is open to full-time engineering roles as well as client work, and can start right away. In short: 3.5 years, from Avasoft to leading five frontend engineers at Zeb, mostly React, TypeScript and Node.js. Pay and relocation are for Naveen to answer.',
    actions: ['career', 'contact'],
  },
  private: {
    exact: true,
    phrase: /\b(salary|ctc|how old|his age|age of|married|girlfriend|boyfriend|wife|husband|religion|caste|home address|net worth|earn)\b/i,
    say: 'That is Naveen’s to share, not mine. Ask them directly if it matters for what you are planning.',
    actions: ['whatsapp', 'contact'],
  },
  data: {
    phrase: /(which|what) (database|db)|\b(databases?|db)\b/i,
    say: 'PostgreSQL first. SiteLedger keeps attendance, payroll and stock in it. MySQL and Redis are on the skills list too, and Naveen knows the basics of MongoDB. The choice follows your data, not fashion.',
    actions: ['stack', 'work'],
  },
  choose: {
    exact: true,
    phrase: /(best|right|which|better).{0,20}(framework|technology|tech|stack|language|platform|tool)/i,
    say: 'It depends on the job, not on fashion. For a site that has to be found on Google, Next.js is a strong pick, and Naveen used it for Zetory. For an app people work in all day, React with Node.js and PostgreSQL, like SiteLedger. For a normal shop, Shopify is often the sensible base. Tell me what yours has to do.',
    actions: ['stack', 'whatsapp'],
  },
  joke: {
    exact: true,
    phrase: /\b(joke|funny|make me laugh|trick|sing|dance)\b/i,
    say: 'I tried to fetch some data once. I brought back a stick. Naveen handles the data now.',
    actions: ['stack'],
  },
  careers: {
    exact: true,
    phrase: /(internship|intern|training|course|programme|program for students)\b|(work|job|career|vacancy) (at|with|in) innestolabs|\binterns?\b/i,
    say: 'innestolabs has no open roles right now. It does run a paid programme where college students build one real project through to a live URL. The details are on innestolabs.com under Careers.',
    actions: ['studio'],
  },
  empire: {
    words: 'empire estimator construct builder raj',
    say: 'Empire Constructions is a construction firm in Tamil Nadu. Every quote used to take about 3 hours of calls between the site, the office and suppliers. Naveen built a website with an estimator that holds material and labour rates and gives a professional quote in under 5 minutes, from any device. It is live now.',
    more: 'It uses React, TypeScript and Node.js. The site sends enquiries into the same tool, so a lead arrives with the details needed to price it.',
    actions: ['live', 'proof'],
  },
  siteledger: {
    words: 'siteledger ledger',
    phrase: /site ?ledger/i,
    say: 'SiteLedger is innestolabs’ own product, still in development. Building sites keep attendance, payroll, inventory and equipment in one app instead of six notebooks, in English, Tamil or Hindi, and the office sees it the same evening. It runs on React, Node.js and PostgreSQL.',
    actions: ['work'],
  },
  zetory: {
    words: 'zetory',
    say: 'Zetory is a 37-page site for a technology and talent company with five businesses. It is built and scores 100 for accessibility and 96 to 99 for performance on Google Lighthouse. It isn’t public yet, so there are no business results to quote.',
    actions: ['work'],
  },
  built: {
    phrase: /\b(demo|samples?|examples?)\b|what.{0,20}(built|made|done|worked on|created)|(show|see).{0,16}(work|project|example|sample|portfolio)|(past|previous|recent|other) (work|projects?|clients?)/i,
    words: 'portfolio example sample casestudy projects',
    hints: 'work built clients',
    say: 'Empire Constructions is live: a site whose estimator turned a 3-hour quote into under 5 minutes. Zetory is 37 pages scoring 100 for accessibility, built and waiting to go public. SiteLedger is innestolabs’ own app for building sites, in development. Before that came products for a million users at Avasoft and 100,000 at Zeb.',
    more: 'Two more are in progress: a farm-shop online store, and a retail app with four kinds of user. This page is Naveen’s work too.',
    actions: ['work', 'live'],
  },
  experience: {
    phrase: /how (many|much) (years|experience)|work(ed)? (at|for|before)|background/i,
    words: 'experience experienced career avasoft zeb years resume cv history senior',
    say: 'Three and a half years. At Avasoft, 2023 to 2025: an app for about a million people, and a PDF export with 40% fewer errors. At Zeb, 2025 to 2026: leading five frontend engineers on a platform with more than 100,000 users. Since March 2026, client work and products as innestolabs.',
    actions: ['career'],
  },
  study: {
    words: 'education degree study studied college university qualif mca bca certific graduat',
    say: 'An MCA from PSG College of Arts and Science, 2021 to 2023, and a BCA from St. Joseph College of Arts and Science, 2018 to 2021.',
    actions: ['career'],
  },
  skills: {
    phrase: /(tech|technology) stack|what (tech|technolog|language|tool)|good at|speciali[sz]/i,
    words: 'skill stack technolog framework expertise fullstack frontend backend',
    say: 'React and TypeScript for screens, Node.js and Express on the server, PostgreSQL for data, AWS to run it. Each one has been used on real products: Naveen owned the React and TypeScript architecture at Zeb, and built the Node.js APIs behind Avasoft’s reports. Name any technology and I will tell you where it was used.',
    actions: ['stack', 'career'],
  },
  design: {
    words: 'design figma ui ux branding logo graphic layout animation 3d',
    say: 'Yes, you approve every screen before it is coded, and Naveen turns Figma designs into working screens. This page is a fair sample: the 3D, the circuit and the animation were made for it, with no template. For logos or full branding, ask first.',
    actions: ['stack', 'whatsapp'],
  },
  quality: {
    words: 'test quality bug qa jest broken error',
    say: 'With automated tests and a person clicking. Naveen wrote Jest tests on the Avasoft app that about a million people use, and CI/CD checks each change before it goes live. You also click a new build every week, so you see the state of things yourself.',
    actions: ['career', 'stack'],
  },
  integrate: {
    phrase: /(connect|integrat|link|sync).{0,24}(with|to|my|our|existing)|payment gateway|third[- ]party/i,
    words: 'integrat api webhook tally zoho',
    say: 'Yes. Connecting to what you already use is normal work: payment gateways, WhatsApp and form enquiries, reports, other systems’ APIs. Naveen built the Node.js and Express APIs behind Avasoft’s reports, and live WebSocket updates at Zeb. Name the system and Naveen can confirm it.',
    actions: ['stack', 'whatsapp'],
  },
  thissite: {
    exact: true,
    phrase: /(this|the) (site|website|page|portfolio).{0,24}(built|made|work|created|using|tech)|(built?|made?|make|created?) (this|the) (site|website|page|portfolio)|who (made|built|created) (you|this)|\b3d\b/i,
    say: 'Naveen built this site with React, TypeScript, Three.js and GSAP. The 3D, the circuit you can drive and the board of chips were made for it, with no template. Naveen built me too, and I am the only part that needs feeding.',
    actions: ['drive', 'stack'],
  },
  studio: {
    phrase: /what (is|does|are) (innesto|innestolabs|the (studio|company))|(your|his|the) company/i,
    words: 'innesto innestolab studio company graft founder',
    say: 'innestolabs is the studio Naveen founded in 2026. It builds websites, stores, apps and custom software, and its own product, SiteLedger. You deal directly with the engineer writing your code. The name comes from innesto, Italian for a graft: two things joined until they grow as one.',
    actions: ['studio', 'proof'],
  },
  game: {
    words: 'game race drive lap circuit formula f1 car track',
    say: 'The circuit is Naveen’s logo, and you can drive it. Brake for the hairpins and keep the sound on. I will be in the cockpit.',
    actions: ['drive'],
  },
  nioh: {
    phrase: /who are you|your name|are you (a |an )?(real|human|bot|robot|ai|dog|person)|good (boy|girl|dog)/i,
    words: 'nioh dog breed puppy woof bark shih',
    say: 'I am Nioh, Naveen’s Shih Tzu. This version of me is an AI that knows Naveen’s work. The real one is probably asleep.',
  },
  help: {
    phrase: /what can (you|i) (do|ask|help)|how can you help|^help\b/i,
    say: 'Ask me whether Naveen can build what you need and I will show you what backs it up. I can also explain how a project runs, what affects the price, the skills, or the career so far.',
    actions: ['proof', 'stack'],
  },
  naveen: {
    phrase: /(who|what).{0,8}(is|does) (naveen|he|she|they|your owner)( do)?\W*$|who.{0,8}naveen|about (naveen|him|her|yourself)/i,
    hints: 'naveen kennedy who owner',
    say: 'Naveen John Kennedy is a Full Stack and Applied AI Engineer in Chennai and the founder of innestolabs. 3.5 years in: an app for about a million people at Avasoft, a team of five at Zeb, and now a live client site that cut quoting from 3 hours to under 5 minutes.',
    actions: ['career', 'work'],
  },
  thanks: {
    phrase: /^(ok(ay)?|cool|great|nice|perfect|awesome|got it|thank(s| you)?|thx|bye|goodbye|see you)\b.{0,20}$/i,
    say: 'Any time. If you want to take it further, Naveen is one message away.',
    actions: ['whatsapp', 'contact'],
  },
  hello: {
    phrase: /^(hi+|hey+|hello+|hola|vanakkam|namaste|yo|good (morning|evening|afternoon))\b.{0,16}$/i,
    say: 'Hello! Tell me what you want built, or ask what Naveen has already shipped, and I will show you the proof.',
    actions: ['work'],
  },
}

/** Where each technology was really used. */
const used: [RegExp, string][] = [
  [/\breact(\.?js)?\b(?! native)/i, 'React builds the screens you see. It is Naveen’s strongest tool: owner of the React architecture at Zeb, part of taking Avasoft’s React app from 200,000 lines to 50,000, and it runs Empire’s live site and this one.'],
  [/\breact native\b/i, 'React Native makes one app for both Android and iPhone. innestolabs uses it for mobile work, and a retail app with four roles is in development. There is no finished one to show yet.'],
  [/\btypescript\b|\bts\b/i, 'TypeScript is JavaScript that catches mistakes while you type. Naveen owned the TypeScript architecture at Zeb and used it on Empire, SiteLedger, Zetory and this site.'],
  [/\bjavascript\b|\bjs\b/i, 'JavaScript is the language every browser speaks, and it is under everything Naveen builds, on screens and on servers.'],
  [/\bnode(\.?js)?\b|\bexpress(\.?js)?\b/i, 'Node.js and Express run the server side. Naveen built the APIs behind Avasoft’s reports with them, and they are used on Empire and SiteLedger.'],
  [/\bnext(\.?js)?\b/i, 'Next.js builds fast, search-friendly React sites. Naveen used it for Zetory, which scores 96 to 99 for performance and 100 for accessibility on Lighthouse.'],
  [/\btailwind/i, 'Tailwind is a quick way to style pages. Naveen used it on Zetory’s 37 pages.'],
  [/\bthree(\.?js)?\b|\bwebgl\b|\bgsap\b/i, 'Three.js draws 3D in the browser and GSAP moves things. You are looking at the proof: Naveen made this site with both.'],
  [/\bpostgres(ql)?\b/i, 'PostgreSQL is a database that keeps records in order. SiteLedger is built on it.'],
  [/\b(mysql|redis)\b/i, 'Yes, it is on Naveen’s skills list. MySQL keeps records that have to add up, and Redis is short-term memory that makes common answers fast.'],
  [/\bmongo(db)?\b/i, 'Naveen knows the basics of MongoDB and says so. The stronger choice here is PostgreSQL, which SiteLedger runs on.'],
  [/\b(aws|lambda|amazon web)\b/i, 'AWS is Amazon’s cloud. The Node.js APIs Naveen built at Avasoft were released there through CI/CD.'],
  [/\bci ?\/? ?cd\b|\bgit(hub)?\b(?! copilot)/i, 'Git keeps the full history of the code, and CI/CD checks each change and puts it live. Naveen shipped Avasoft’s APIs to AWS that way.'],
  [/\bwebsockets?\b|\breal[- ]?time\b/i, 'WebSockets push updates to a screen without refreshing. Naveen used them at Zeb, where live updates made operations 25% more efficient.'],
  [/\b(redux|context api)\b/i, 'Redux keeps every part of a big app agreeing on the same facts. It is on Naveen’s skills list, next to React’s own Context API.'],
  [/\b(jwt|oauth2?)\b/i, 'JWT and OAuth2 are how an app proves who you are, like “Sign in with Google”. Both are on Naveen’s skills list.'],
  [/\b(shopify|woo ?commerce|wordpress)\b/i, 'innestolabs builds stores on Shopify and WooCommerce, which runs on WordPress, or fully custom when your rules won’t fit a platform. A farm-shop store is in progress, so there is no finished one to show yet.'],
]
const unlisted = /\b(python|django|flask|fast ?api|php|laravel|angular|vue(\.?js)?|svelte|ruby|rails|java|spring|kotlin|swift|flutter|dart|golang|rust|c\+\+|c#|\.net|docker|kubernetes|terraform|azure|gcp|firebase|supabase|graphql|webflow|wix|framer|magento|salesforce|sap|unity|unreal|blockchain|web3|solidity|langchain|langgraph|rag|tensorflow|pytorch)\b/i

/** Plain-language explanations, each tied back to something real. */
const terms: [RegExp, string][] = [
  [/\bfull[- ]?stack\b/i, 'Full stack means one person can build all of it: the screens, the server behind them and the database. Naveen did exactly that on Empire Constructions, from scope to launch.'],
  [/\bfront ?-?end\b/i, 'The frontend is everything you see and touch. Naveen led five frontend engineers on it at Zeb.'],
  [/\bback ?-?end\b/i, 'The backend is the part that checks, calculates and answers behind the screen. Naveen built the Node.js APIs behind Avasoft’s reports.'],
  [/\bapis?\b/i, 'An API is the agreed way two programs ask each other for things, like a waiter between your table and the kitchen. Naveen built the Node.js and Express APIs behind Avasoft’s reports.'],
  [/\bdatabases?\b/i, 'A database is where a business’s records live so they can be found again in a second. SiteLedger keeps attendance, payroll and stock in PostgreSQL.'],
  [/\bseo\b/i, 'SEO is making pages that search engines can read and trust. innestolabs builds real HTML pages with structured data and a sitemap. Reviews and your Google profile are the other half.'],
  [/\bmvp\b/i, 'An MVP is the smallest version of a product people would really use and pay for. innestolabs prices that first, then the next stage once real users are on it.'],
  [/\bsaas\b/i, 'SaaS is software people pay for monthly and use in the browser. SiteLedger is innestolabs building one of its own.'],
  [/\bpwa\b|progressive web/i, 'A PWA is a website you can add to your home screen like an app, with no app store. innestolabs suggests it when a store download would only get in the way.'],
  [/\blighthouse\b/i, 'Lighthouse is Google’s own test of how fast, usable and accessible a page is, out of 100. Zetory scores 100 for accessibility and 96 to 99 for performance.'],
  [/\bcost estimator\b|\bestimator\b/i, 'It is a small tool on a website that works out a price from what the visitor types in. Empire’s gives a professional quote in under 5 minutes instead of 3 hours.'],
]

const near = (a: string, b: string) => {
  // One slip of the finger: a letter wrong, missing, extra or swapped.
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  const [x, y] = [a.slice(i), b.slice(i)]
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2))
}
const hits = (tokens: string[], stems = '') =>
  stems ? stems.split(' ').filter(s => tokens.some(t => t === s || (s.length > 3 && t.startsWith(s)) || (s.length > 5 && t.length > 5 && near(t, s)))).length : 0

function rank(question: string) {
  const tokens = question.toLowerCase().replace(/[’']/g, '').split(/[^a-z0-9+#-]+/).filter(Boolean)
  return Object.entries(topics)
    .map(([id, t]) => {
      const sure = hits(tokens, t.words) * 2 + (t.phrase?.test(question) ? (t.exact ? 8 : 5) : 0)
      return { id, topic: t, score: sure + (sure || !t.words ? hits(tokens, t.hints) : 0) }
    })
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score)
}

const MORE = /^(yes|yeah|yep|sure|ok(ay)?|please|go on|and|more|why|how so|really|tell me( some)? more|more (details?|info|about (it|that|this))|explain( more)?|elaborate|details?|continue|what else)\b.{0,24}$/i
const ABOUT_WORK = /\b(project|build|built|develop|code|coding|program|web|site|app|software|online|digital|business|company|client|work|skill|tech|engineer|design|data|user|product|service|feature|page|deliver|hire)\w*|\b(can|do|does|did|will|would|could|have|has) (you|u|he|she|they|naveen)\b.{0,30}\b(do|make|create|offer|provide|handle|help|use|know)\b/i
const ABOUT_NAVEEN = /\b(naveen|he|him|his|she|her|they|them)\b/i

/** The first two sentences, for joining a second answer on. */
const brief = (text: string) => (text.match(/[^.!?]+(?:[.!?](?=\S)[^.!?]*)*[.!?]+["”]?/g) ?? [text]).slice(0, 2).join('').trim()

/** Answers from what is written above. `earlier` is what the visitor asked before, oldest first. */
export function answer(question: string, earlier: string[] = []): Reply {
  const q = question.trim()
  if (MORE.test(q) && earlier.length) {
    const last = [...earlier].reverse().map(e => rank(e)[0]).find(r => r && !['thanks', 'hello'].includes(r.id))
    if (last?.topic.more) return { text: last.topic.more, actions: last.topic.actions }
    if (last) return { text: `That is the short version, and I would rather not pad it. ${ASK}`, actions: last.topic.actions }
  }
  const found = rank(q)
  const best = found[0]
  const explains = /\b(what('?s| is| are| does)|meaning|mean|define|explain)\b/i.test(q)
  const tech = used.filter(([name]) => name.test(q))
  const other = q.match(unlisted)?.[0]
  const doubting = best && ['trust', 'price', 'time', 'unhappy', 'why', 'choose'].includes(best.id) && best.score >= 5

  if (!doubting) {
    if (other) {
      const also = tech[0]?.[1] ?? 'What is proven is React, TypeScript, Node.js, PostgreSQL and AWS, on products used by up to a million people.'
      return { text: `${other[0].toUpperCase()}${other.slice(1)} isn’t one Naveen lists here, so I won’t claim it. ${also} If your project needs it, ask Naveen how it would fit.`, actions: ['stack', 'whatsapp'] }
    }
    if (tech.length) return { text: tech.slice(0, 2).map(t => t[1]).join(' '), actions: ['stack', 'work'] }
    const term = explains || /difference|\bvs\b/i.test(q) ? terms.filter(([name]) => name.test(q)).slice(0, 2) : []
    if (term.length) return { text: term.map(t => t[1]).join(' '), actions: ['stack', 'contact'] }
  }
  if (best && best.score >= 2) {
    const second = found[1]
    // Two questions in one breath get two answers.
    if (second && second.score >= 5 && best.score >= 5 && /\band\b|\?.+\?|,|\balso\b/i.test(q)) {
      return { text: `${brief(best.topic.say)} ${brief(second.topic.say)} ${ASK}`, actions: [...new Set([...(best.topic.actions ?? []).slice(0, 1), ...(second.topic.actions ?? []).slice(0, 1)])] }
    }
    return { text: best.topic.say, actions: best.topic.actions }
  }
  if (ABOUT_WORK.test(q)) {
    return {
      text: 'I don’t have that written down, and I won’t guess for Naveen. What I can stand behind: Empire Constructions is live and cut a 3-hour quote to under 5 minutes, and every project has its scope, price and dates in writing with a build to click each week. Put this one to Naveen and you will hear back within one business day.',
      actions: ['whatsapp', 'proof'],
    }
  }
  if (ABOUT_NAVEEN.test(q)) {
    return { text: 'Naveen never told me that one. I am better on the work: what is built, what clients said, and how a project gets finished.', actions: ['work', 'whatsapp'] }
  }
  return {
    text: 'That one is outside my yard. I know Naveen’s work: what is built, how a project runs, what affects the price, and the skills behind it. Try me on any of those.',
    actions: ['work'],
  }
}
