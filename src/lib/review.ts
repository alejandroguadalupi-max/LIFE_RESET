import { addDays, diffDays, fromKey, WEEKDAY_NAMES } from './date'
import { hasWriting } from './daylog'
import { habitDay } from './stats'
import type { AppData, DateKey, LifeEvent } from './types'

/* ---------- Resumen de 7 días ---------- */

export interface RangeStats {
  days: DateKey[]
  habitRate: number | null
  tasksDone: number
  diaryDays: number
  /** Media de minutos en redes de los días apuntados. */
  socialAvg: number | null
  urges: number
  activeDays: number
  moodAvg: number | null
  bestDay: { day: DateKey; label: string; actions: number } | null
}

export function rangeStats(data: AppData, from: DateKey, to: DateKey): RangeStats {
  const days: DateKey[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d)
  let due = 0
  let done = 0
  let activeDays = 0
  let diaryDays = 0
  let urges = 0
  const moods: number[] = []
  const social: number[] = []
  let bestDay: RangeStats['bestDay'] = null
  for (const d of days) {
    const h = habitDay(data, d)
    due += h.due
    done += h.done
    const a = data.activity[d] ?? 0
    if (a > 0) activeDays++
    if (a > 0 && (!bestDay || a > bestDay.actions)) bestDay = { day: d, label: WEEKDAY_NAMES[(fromKey(d).getDay() + 6) % 7], actions: a }
    if (hasWriting(data.journal[d])) diaryDays++
    const m = data.journal[d]?.mood
    if (m) moods.push(m)
    if (data.social[d] !== undefined) social.push(data.social[d])
    urges += data.urges[d] ?? 0
  }
  const set = new Set(days)
  const tasksDone = data.tasks.filter((t) => t.done && t.completedOn && set.has(t.completedOn)).length + days.reduce((n, d) => n + (data.taskLog[d]?.length ?? 0), 0)
  const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)
  return { days, habitRate: due ? done / due : null, tasksDone, diaryDays, socialAvg: avg(social), urges, activeDays, moodAvg: avg(moods), bestDay }
}

/** Últimos 7 días (hasta hoy) y los 7 anteriores, para comparar. */
export function last7Review(data: AppData, today: DateKey) {
  return { cur: rangeStats(data, addDays(today, -6), today), prev: rangeStats(data, addDays(today, -13), addDays(today, -7)) }
}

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
