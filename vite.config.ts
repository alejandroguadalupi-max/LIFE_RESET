import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // Rutas relativas: funciona igual en GitHub Pages (/LIFE_RESET/), Vercel o Netlify
  base: './',
  plugins: [react(), tailwindcss()],
})
