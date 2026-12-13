import { useEffect, useState } from 'react'

/**
 * "Añadir a la pantalla de inicio".
 * Chrome/Edge (Android y ordenador) avisan con `beforeinstallprompt` y dejan instalar con un toque.
 * Safari (iPhone/iPad) no tiene esa opción: solo se puede desde Compartir → "Añadir a pantalla de inicio".
 */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: InstallPromptEvent | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as InstallPromptEvent
    notify()
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    notify()
  })
}

export type Platform = 'ios' | 'android' | 'desktop'

export function platform(): Platform {
  const ua = navigator.userAgent
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  return 'desktop'
}

export const isInstalled = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

export function useInstall() {
  const [, setV] = useState(0)
  useEffect(() => {
    const l = () => setV((v) => v + 1)
    listeners.add(l)
    return () => void listeners.delete(l)
  }, [])
  return {
    installed: isInstalled(),
    canPrompt: !!deferred,
    platform: platform(),
    /** Abre el diálogo del navegador. Devuelve true si la persona aceptó. */
    prompt: async () => {
      if (!deferred) return false
      await deferred.prompt()
      const { outcome } = await deferred.userChoice
      deferred = null
      notify()
      return outcome === 'accepted'
    },
  }
}
