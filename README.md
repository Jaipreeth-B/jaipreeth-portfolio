# Jaipreeth Balla, portfolio

One engineer, two portfolios. The opening screen is cut in half by a slash: pick the game side or the software side, and switch between them at any time.

**Live:** https://jaipreeth-portfolio.vercel.app/

| Address | What it is |
| --- | --- |
| `/` | The opening screen |
| `/game` | Game development: a tour of a 3D island you can also play |
| `/software` | Software engineering: projects built from 20,000 3D beads |

`/game` and `/software` are real links with their own titles, so each can go on the matching résumé.

## The two ideas

**Game side.** The whole page happens on one 3D island. Scrolling flies the camera from landmark to landmark, and each one stands for a game, a job or a result. The island is drawn as a black-and-white manga page until a pulse of sound floods it with cel-shaded colour. Press Play to walk around it yourself, with an eyeless creature that hunts by sound. Its rules come from Isle of Echoes: 2.2 times hearing gain, ground that blocks sound, louder and quieter surfaces, and thunder that hides your steps. Along the way there is a seeded 3D creature generator, the moon health bar from Skyline Dash, and a playable port of the Java text adventure.

**Software side.** Each bead is one request from the CalenAI load test, replayed at its measured peak of 179.6 requests per second. As you scroll, the same beads build a calendar, a rate-limited queue, a risk matrix, two charging bays and more. Drag sideways to turn them.

## Stack

React 19, TypeScript, Three.js through React Three Fiber, custom GLSL shaders, Zustand and Vite. There are no 3D model files or image textures: the island, characters, landmarks and lettering are all built in code.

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

Camera stops on the island are in `src/game/island/shots.ts`, in the same order as the sections in `GamePage.tsx`. Bead figures are in `src/software/formations.ts`.

Two stills are shown while the 3D loads and in browsers without WebGL. If you change either scene, capture them again with `scripts/posters.mjs`.

## Accessibility

Both sides work without WebGL, by keyboard, and with reduced motion turned on. Everything on the island is also written on the cards beside it.
