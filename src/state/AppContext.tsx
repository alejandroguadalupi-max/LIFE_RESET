import { createContext, useContext, type ReactNode } from 'react'
import { useLifeReset } from './useLifeReset'

type AppState = ReturnType<typeof useLifeReset>

const AppContext = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const state = useLifeReset()
  return <AppContext.Provider value={state}>{children}</AppContext.Provider>
}

export function useApp(): AppState {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp debe usarse dentro de <AppProvider>')
  return ctx
}
