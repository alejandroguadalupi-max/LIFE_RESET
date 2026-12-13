import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * Mete el CSS y el JS dentro de index.html.
 * GitHub Pages a veces sirve archivos vacíos (0 bytes) para algunos assets: si falla el CSS,
 * la web se ve sin estilos. Con todo en un único HTML, o carga entera o no carga.
 */
function inlineEverything(): Plugin {
  return {
    name: 'inline-everything',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = Object.values(bundle).find((f) => f.type === 'asset' && f.fileName === 'index.html')
      if (!html || html.type !== 'asset') return
      let src = String(html.source)
      for (const [name, file] of Object.entries(bundle)) {
        if (file.type === 'chunk' && file.isEntry) {
          const re = new RegExp(`<script[^>]*src="[^"]*${escapeRe(file.fileName)}"[^>]*></script>`)
          if (!re.test(src)) continue
          const code = file.code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--')
          src = src.replace(re, () => `<script type="module">${code}</script>`)
          delete bundle[name]
        } else if (file.type === 'asset' && file.fileName.endsWith('.css')) {
          const re = new RegExp(`<link[^>]*href="[^"]*${escapeRe(file.fileName)}"[^>]*>`)
          if (!re.test(src)) continue
          // Las rutas relativas del CSS (fuentes) apuntaban a su carpeta: ahora el CSS vive en index.html
          const dir = file.fileName.includes('/') ? file.fileName.slice(0, file.fileName.lastIndexOf('/') + 1) : ''
          const css = String(file.source)
            .replace(/url\(\s*(['"]?)\.\//g, (_m, q: string) => `url(${q}./${dir}`)
            .replace(/<\/style/gi, '<\\/style')
          src = src.replace(re, () => `<style>${css}</style>`)
          delete bundle[name]
        }
      }
      html.source = src
    },
  }
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export default defineConfig({
  // Rutas relativas: funciona igual en GitHub Pages (/LIFE_RESET/), Vercel o Netlify
  base: './',
  plugins: [react(), tailwindcss(), inlineEverything()],
  build: {
    // Los logos (≈10 KB) van dentro del código: no dependen de otra descarga
    assetsInlineLimit: 16384,
  },
})
