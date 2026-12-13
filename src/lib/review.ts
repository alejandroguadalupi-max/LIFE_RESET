import { addDays, diffDays, fromKey, weekStart, WEEKDAY_NAMES } from './date'
import { habitDay } from './stats'
import type { AppData, DateKey, LifeEvent } from './types'

/* ---------- Resumen semanal ---------- */

export interface WeekStats {
  start: DateKey
  days: DateKey[]
  habitRate: number | null
  habitsDone: number
  tasksDone: number
  intentionsDone: number
  diaryDays: number
  goalsDone: number
  focusMin: number
  mindfulMin: number
  activeDays: number
  moodAvg: number | null
  sleepAvg: number | null
  spent: number
  bestDay: { day: DateKey; label: string; actions: number } | null
}

export function weekStats(data: AppData, start: DateKey, until: DateKey): WeekStats {
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i)).filter((d) => d <= until)
  let due = 0
  let done = 0
  let focusMin = 0
  let mindfulMin = 0
  let activeDays = 0
  let intentionsDone = 0
  let spent = 0
  let diaryDays = 0
  const moods: number[] = []
  const sleeps: number[] = []
  let bestDay: WeekStats['bestDay'] = null
  for (const d of days) {
    const h = habitDay(data, d)
    due += h.due
    done += h.done
    focusMin += data.focus[d] ?? 0
    mindfulMin += data.mindful[d] ?? 0
    const a = data.activity[d] ?? 0
    if (a > 0) activeDays++
    if (a > 0 && (!bestDay || a > bestDay.actions)) bestDay = { day: d, label: WEEKDAY_NAMES[(fromKey(d).getDay() + 6) % 7], actions: a }
    intentionsDone += (data.intentions[d] ?? []).filter((i) => i.done).length
    if (data.journal[d]?.note.trim()) diaryDays++
    const m = data.journal[d]?.mood
    if (m) moods.push(m)
    if (data.sleep[d] !== undefined) sleeps.push(data.sleep[d])
  }
  const set = new Set(days)
  for (const t of data.transactions) if (t.type === 'expense' && set.has(t.date)) spent += t.amount
  const tasksDone = data.tasks.filter((t) => t.done && t.completedOn && set.has(t.completedOn)).length + days.reduce((n, d) => n + (data.taskLog[d]?.length ?? 0), 0)
  const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)
  return {
    start,
    days,
    habitRate: due ? done / due : null,
    habitsDone: done,
    tasksDone,
    intentionsDone,
    diaryDays,
    goalsDone: (data.goalLog[start] ?? []).length + (data.goalsWeek === start ? data.goals.filter((g) => g.done).length : 0),
    focusMin,
    mindfulMin,
    activeDays,
    moodAvg: avg(moods),
    sleepAvg: avg(sleeps),
    spent,
    bestDay,
  }
}

/** Semana pasada completa y la anterior, para comparar. */
export function lastWeekReview(data: AppData, today: DateKey) {
  const thisWeek = weekStart(today)
  const prevStart = addDays(thisWeek, -7)
  const last = weekStats(data, prevStart, addDays(thisWeek, -1))
  const before = weekStats(data, addDays(prevStart, -7), addDays(prevStart, -1))
  return { last, before }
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

/* ---------- Sueño ---------- */

export function sleepAverage(data: AppData, today: DateKey, days = 7) {
  const xs: number[] = []
  for (let i = 0; i < days; i++) {
    const v = data.sleep[addDays(today, -i)]
    if (v !== undefined) xs.push(v)
  }
  return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null
}
