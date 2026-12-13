import { useEffect } from 'react'
import { useApp } from '../state/AppContext'

const BG = { light: '#faf9f6', dark: '#0c0b10' }

/** Aplica el tema (claro/oscuro/sistema) y el color de acento a toda la app. */
export function ThemeManager() {
  const { data } = useApp()
  const { theme, accent } = data.settings

  useEffect(() => {
    const root = document.documentElement
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && mq.matches)
      root.classList.toggle('dark', dark)
      root.dataset.accent = accent
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? BG.dark : BG.light)
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme, accent])

  return null
}
