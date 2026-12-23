export interface Project {
  id: string
  name: string
  kind: string
  summary: string
  points: string[]
  figures: { value: string; label: string }[]
  stack: string[]
  links: { label: string; href: string }[]
  /** What the 20,000 beads are drawing while this project is on screen. */
  caption: string
}

const gh = 'https://github.com/Jaipreeth-B'

export const projects: Project[] = [
  {
    id: 'calenai',
    name: 'CalenAI',
    kind: 'AI calendar, team project',
    summary:
      'A calendar you talk to. The model never writes to the database by itself: it calls tools on a Go API that checks dates, conflicts and time zones first.',
    points: [
      'Collapsed 30 recursive model round-trips into one atomic transaction with a batch add_tasks tool.',
      'Detects overlapping events with row-level locking, returns a 409, and lets the user keep both.',
      'Takes the current time from the client in request headers, so the model cannot guess the date. All 10 categories in the anti-hallucination suite pass.',
    ],
    figures: [
      { value: '179.6', label: 'requests per second at peak' },
      { value: '5.2 ms', label: 'median latency' },
      { value: '0', label: 'server errors in 20,000 requests' },
    ],
    stack: ['Go', 'Gin', 'PostgreSQL', 'SQLite', 'Svelte', 'OpenRouter', 'Render'],
    links: [
      { label: 'Live demo', href: 'https://calen-ai-cloud.vercel.app/' },
      { label: 'Source', href: `${gh}/CalenAI-Cloud` },
    ],
    caption: 'A month in the calendar. The 30 blue days are filled by one transaction. Drag to turn it.',
  },
  {
    id: 'scheduler',
    name: 'Email Scheduler',
    kind: 'Delayed job processing',
    summary:
      'Bulk email campaigns that go out at the right minute and stay inside hourly sending limits, with the API and the worker running as separate processes.',
    points: [
      'Schedules with BullMQ delayed jobs in Redis instead of cron polling.',
      'Enforces per-sender hourly limits with an atomic Redis Lua script, safe across concurrent workers.',
      'Moves a rate-limited job to the next hour instead of dropping it, and checks idempotency before each send to prevent duplicates.',
    ],
    figures: [],
    stack: ['TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'Prisma', 'Redis', 'BullMQ', 'Next.js'],
    links: [
      { label: 'Live demo', href: 'https://email-scheduler-bj-eight.vercel.app/' },
      { label: 'Source', href: `${gh}/email-scheduler` },
    ],
    caption: 'Queued jobs above, sent mail below, and the hourly limit at the neck.',
  },
  {
    id: 'riskwise',
    name: 'RiskWise on AWS',
    kind: 'Multi-agent supply-chain risk analysis',
    summary:
      'An AWS-native rebuild of the RiskWise hackathon design. Four agents watch equipment schedules and trade news, then write one cited risk report.',
    points: [
      'The schedule agent uses no language model at all, because the arithmetic has to be exact.',
      'The political-risk agent may only cite the numbered articles it was given, and its rating is checked before it reaches the matrix.',
      'Every agent falls back to deterministic logic if Bedrock fails, so a report is still produced. The whole stack deploys from AWS CDK.',
    ],
    figures: [],
    stack: ['Python', 'FastAPI', 'LangGraph', 'Amazon Bedrock', 'ECS Fargate', 'pgvector', 'AWS CDK', 'Next.js'],
    links: [{ label: 'Source', href: `${gh}/riskwise-aws` }],
    caption: 'The risk matrix: likelihood by impact. Blue columns score 15 or more, which is critical.',
  },
  {
    id: 'chargesentry',
    name: 'ChargeSentry',
    kind: 'Real-time safety controller on QNX 8.0',
    summary:
      'Isolates one faulty e-scooter charging bay without touching the healthy ones, and cuts power independently if the controller itself freezes.',
    points: [
      'A high-priority isolator process receives samples by QNX message passing, and a timer pulse catches a sensor that goes silent.',
      'An Arduino watchdog releases both relays when the 200 ms heartbeat stops changing.',
      'Trips are latched: only an operator can re-arm a bay, and only with healthy readings. Verified on a QNX virtual machine with simulated hardware so far.',
    ],
    figures: [
      { value: '105', label: 'unit-test checks passing' },
      { value: '21', label: 'acceptance checks passing' },
    ],
    stack: ['C++', 'QNX 8.0', 'Raspberry Pi 4', 'Arduino', 'ESP32'],
    links: [{ label: 'Source', href: `${gh}/ChargeSentry` }],
    caption: 'Two charging bays. One is isolated, the other stays live, and the heartbeat runs below.',
  },
]

export const otherWork = [
  {
    name: 'Lung cancer prediction',
    text: 'The Cantilever Labs project: seven Scikit-learn and XGBoost classifiers compared in one Streamlit app.',
    stack: 'Python, Scikit-learn, XGBoost, Streamlit',
    href: `${gh}/Lung-Cancer-Prediction`,
  },
  {
    name: 'SALUS',
    text: 'A healthcare assistant built as a college team project. I worked on the voice assistant: its API routes, language-model service and front-end wiring.',
    stack: 'FastAPI, React, Groq, ElevenLabs',
    href: 'https://github.com/Jay-7374/MedAI---IP',
  },
  {
    name: 'Hadoop MapReduce jobs',
    text: 'Word count, temperature, movie and hashtag analysis, each written as its own mapper, reducer and driver.',
    stack: 'Java, Hadoop',
    href: `${gh}/hadoop`,
  },
  {
    name: 'DSA practice',
    text: 'My working archive of LeetCode solutions, grouped by topic and mostly in C++.',
    stack: 'C++',
    href: `${gh}/DSA-Practice`,
  },
]

export const softwareSkills = [
  { group: 'Languages', items: ['Go', 'Python', 'C++', 'C', 'Java', 'JavaScript', 'TypeScript', 'SQL'] },
  { group: 'Backend', items: ['Gin', 'Node.js', 'Express', 'FastAPI', 'REST APIs', 'BullMQ', 'Prisma'] },
  { group: 'Data', items: ['PostgreSQL', 'Redis', 'SQLite', 'Pandas', 'NumPy', 'Scikit-learn'] },
  { group: 'AI systems', items: ['LLM tool-calling', 'Agentic workflows', 'LangGraph', 'MLOps'] },
  { group: 'Front end and tools', items: ['React', 'Next.js', 'Docker', 'Git', 'Linux'] },
]
