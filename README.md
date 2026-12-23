# Jaipreeth Balla, portfolio

One engineer, two portfolios. The opening screen is cut in half by a slash: pick the game side or the software side, and switch between them at any time.

**Live:** https://jaipreeth-portfolio.vercel.app/

| Address | What it is |
| --- | --- |
| `/` | The opening screen |
| `/game` | Game development: a playable 3D island, Isle of Echoes, and other games |
| `/software` | Software engineering: projects told by 20,000 moving dots |

`/game` and `/software` are real links with their own titles, so each can go on the matching résumé.

## The two ideas

**Game side.** The island is a black-and-white manga page. Sending an echo floods it with cel-shaded colour, and the eyeless creature that lives there hears it too. The rules come from Isle of Echoes: 2.2 times hearing gain, ground that blocks sound, louder and quieter surfaces, and thunder that hides your steps. The page below it has a seeded creature generator, the moon health bar from Skyline Dash, and a playable port of the Java text adventure.

**Software side.** Each dot is one request from the CalenAI load test, replayed at its measured peak of 179.6 requests per second. As you scroll, the same dots become a calendar, a rate-limited queue, a risk matrix and two charging bays.

## Stack

React 19, TypeScript, Three.js through React Three Fiber, custom GLSL shaders, Zustand and Vite. There are no 3D model files or image textures: the island, characters and landmarks are all built in code.

## Run it

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

Vercel builds from `vercel.json`, so no dashboard settings are needed.

## Where to edit

| To change | Edit |
| --- | --- |
| Contact details, education, certificates | `src/data/profile.ts` |
| Jobs | `src/data/experience.ts` |
| Software projects and skills | `src/data/software.ts` |
| Island places, Isle of Echoes facts, game skills | `src/data/games.ts` |
| Résumé files | `public/resume/` (keep the file names) |

The stills on the opening screen are captures of the two 3D scenes. If you change either scene, capture them again with `scripts/posters.mjs`.

## Accessibility

Both sides work without WebGL, by keyboard, and with reduced motion turned on. Everything on the island is also written on the page below it.
