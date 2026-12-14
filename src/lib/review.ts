import { diffDays } from './date'
import type { AppData, DateKey, LifeEvent } from './types'

/* ---------- Fechas importantes ---------- */

/** Próxima vez que ocurre un evento (los anuales se repiten cada año). */
export function nextOccurrence(e: LifeEvent, today: DateKey): DateKey {
  if (!e.yearly) return e.date
  const [, m, d] = e.date.split('-')
  const year = Number(today.slice(0, 4))
  const thisYear = `${year}-${m}-${d}`
  return thisYear >= today ? thisYear : `${year + 1}-${m}-${d}`
}

export function upcomingEvents(data: AppData, today: DateKey) {
  return data.events
    .map((e) => {
      const next = nextOccurrence(e, today)
      return { event: e, next, daysLeft: diffDays(today, next) }
    })
    .filter((x) => x.daysLeft >= 0)
    .sort((a, b) => a.daysLeft - b.daysLeft)
}

/** Años que se cumplen (para cumpleaños/aniversarios con año de origen). */
export function yearsOn(e: LifeEvent, next: DateKey) {
  return Number(next.slice(0, 4)) - Number(e.date.slice(0, 4))
}

/** Fechas importantes que caen un día concreto (las anuales, cada año). */
export function eventsOn(data: AppData, day: DateKey): LifeEvent[] {
  return data.events.filter((e) => (e.yearly ? e.date.slice(5) === day.slice(5) && day >= e.date : e.date === day))
}
