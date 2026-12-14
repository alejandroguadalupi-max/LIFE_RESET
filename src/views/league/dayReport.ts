import { useEffect, useState, useSyncExternalStore } from 'react'
import { missionFor, type DayInputs } from '../../lib/missions'
import { reportDay, type DayReport } from '../../lib/social'
import { habitDay } from '../../lib/stats'
import type { AppData, DateKey } from '../../lib/types'
import { useApp } from '../../state/AppContext'
import { useCloud } from '../../state/CloudContext'
import { refreshFriendsToday, useFriendsToday } from './friendsToday'

/** Lo que cuenta hoy para la liga, sacado de tus datos. */
export function dayInputs(data: AppData, day: DateKey): DayInputs {
  const h = habitDay(data, day)
  const j = data.journal[day]
  return {
    habitsDone: h.done,
    habitsDue: h.due,
    social: data.social[day] ?? null,
    diary: !!(j?.mood || j?.note.trim()),
    mission: data.missions[day] === missionFor(day).id,
  }
}

/* Último informe que ha aceptado el servidor (racha y multiplicador de hoy). */
let last: DayReport | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function useDayReport() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => last,
  )
}

/**
 * Manda a la liga cómo va tu día cada vez que cambia (con un poco de espera para no mandar en cada toque).
 * Solo con sesión y si estás en alguna liga.
 */
export function DayReporter() {
  const { data, today } = useApp()
  const cloud = useCloud()
  const ft = useFriendsToday()
  const inLeague = !!cloud.user && !!ft && ft.leagues > 0
  const inputs = dayInputs(data, today)
  const key = `${cloud.user?.id}|${today}|${JSON.stringify(inputs)}`
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!inLeague) return
    if (sent === key) return
    const t = window.setTimeout(async () => {
      try {
        last = await reportDay(inputs)
        sent = key
        emit()
        refreshFriendsToday()
      } catch {
        // Sin conexión: se reintenta en el próximo cambio o al volver a la app.
      }
    }, 1200)
    return () => window.clearTimeout(t)
  }, [key, inLeague, tick]) // eslint-disable-line react-hooks/exhaustive-deps

  // Al volver a la app, por si cambió el día o falló el último envío.
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState !== 'visible') return
      sent = null
      setTick((t) => t + 1)
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  return null
}

let sent: string | null = null
