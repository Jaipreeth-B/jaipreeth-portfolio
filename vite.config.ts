import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * /game and /software are real links people paste into applications, so each
 * one gets its own HTML file with its own title and description.
 */
const pages = {
  game: {
    title: 'Jaipreeth Balla, gameplay and systems engineer',
    description:
      'Isle of Echoes, a 27K-line Unity 6 survival-horror game, and other games by Jaipreeth Balla. Explore the work on a playable island.',
  },
  software: {
    title: 'Jaipreeth Balla, software engineer',
    description:
      'Go backends, job queues, multi-agent systems on AWS and real-time C++ on QNX by Jaipreeth Balla, B.Tech CSE 2027.',
  },
}

function pageShells(): Plugin {
  return {
    name: 'page-shells',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const index = bundle['index.html']
      if (!index || index.type !== 'asset') return
      const html = String(index.source)
      for (const [name, meta] of Object.entries(pages)) {
        this.emitFile({
          type: 'asset',
          fileName: `${name}/index.html`,
          source: html
            .replace(/<title>.*?<\/title>/s, `<title>${meta.title}</title>`)
            .replace(/(<meta name="description" content=")[^"]*/, `$1${meta.description}`)
            .replace(/(<meta property="og:title" content=")[^"]*/, `$1${meta.title}`)
            .replace(/(<meta property="og:description" content=")[^"]*/, `$1${meta.description}`),
        })
      }
    },
  }
}

export default defineConfig(({ mode }) => ({
  // "preview" mode builds with relative paths, for hosts that serve from a subfolder.
  base: mode === 'preview' ? './' : '/',
  plugins: [react(), ...(mode === 'preview' ? [] : [pageShells()])],
  build: {
    outDir: mode === 'preview' ? 'dist-preview' : 'dist',
    chunkSizeWarningLimit: 1100,
  },
}))
