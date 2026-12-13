import { normalize } from './logic'
import type { AppData } from './types'

/**
 * Capa de almacenamiento. Hoy: localStorage.
 * Para añadir cuentas y base de datos más adelante, crea otro adaptador
 * (p. ej. Supabase/Firebase) que implemente esta interfaz y sincronice en segundo plano,
 * manteniendo localStorage como caché local (enfoque "local-first").
 */
export interface StorageAdapter {
  load(): AppData | null
  save(data: AppData): void
  clear(): void
  /** Avisa cuando los datos cambian desde otra pestaña/dispositivo. Devuelve la función para dejar de escuchar. */
  subscribe(onChange: (data: AppData) => void): () => void
}

export const STORAGE_KEY = 'life-reset:v1'

export const localStorageAdapter: StorageAdapter = {
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? normalize(JSON.parse(raw)) : null
    } catch {
      return null
    }
  },
  save(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      // Almacenamiento lleno o bloqueado (modo privado estricto): la app sigue funcionando en memoria.
    }
  },
  clear() {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignorar */
    }
  },
  subscribe(onChange) {
    const handler = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return
      try {
        const data = normalize(JSON.parse(e.newValue))
        if (data) onChange(data)
      } catch {
        /* ignorar */
      }
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  },
}
