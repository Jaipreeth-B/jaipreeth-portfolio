/**
 * Captures the still images used by the opening screen and as loading posters.
 * Run after changing the island or the dot field:
 *   npm run dev   (in another terminal)
 *   node scripts/posters.mjs http://localhost:5173 public/img
 * Needs Playwright and ImageMagick or a similar tool to convert PNG to WebP.
 */
import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')

const [origin = 'http://localhost:5173', out = 'public/img'] = process.argv.slice(2)
const shots = [
  ['game?poster=manga', 'island-manga', '.opening[data-ready=true]'],
  ['game?poster=colour', 'island-colour', '.opening[data-ready=true]'],
  ['software?poster=0', 'dots-grey', '.stage[data-ready=true]'],
  ['software?poster=1', 'dots-blue', '.stage[data-ready=true]'],
]

const browser = await chromium.launch()
await Promise.all(
  shots.map(async ([path, name, ready]) => {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
    page.on('pageerror', (e) => console.error(name, e.message))
    page.on('console', (m) => m.type() === 'error' && console.error(name, m.text().slice(0, 1500)))
    await page.goto(`${origin}/${path}`)
    await page.addStyleTag({
      content: '.opening-copy,.game-nav,.sound-toggle,.soft-nav,.step{visibility:hidden!important}.soft-nav{display:none!important}*{transition:none!important}',
    })
    await page.waitForSelector(ready, { timeout: 50000 })
    await page.waitForTimeout(2500)
    await page.screenshot({ path: `${out}/${name}.png`, timeout: 50000 })
  }),
)
await browser.close()
