import { bestStreak } from './stats'
import type { AppData, DateKey, Mood } from './types'

/**
 * Resumen del año («Wrapped»). La temporada de la liga acaba el 31 de diciembre:
 * el resumen se puede ver desde ese día hasta el 31 de enero.
 */
export function wrappedYear(today: DateKey): number | null {
  const y = Number(today.slice(0, 4))
  if (today.slice(5) === '12-31') return y
  if (today.slice(5, 7) === '01') return y - 1
  return null
}

const inYear = (day: string, year: number) => day.startsWith(`${year}-`)
const words = (t: string) => t.trim().split(/\s+/).filter(Boolean).length

export interface YearStats {
  year: number
  daysIn: number
  bestStreak: number
  habitChecks: number
  topHabit: { name: string; emoji: string; times: number } | null
  tasksDone: number
  diaryDays: number
  words: number
  photos: number
  topMood: Mood | null
  goalNotes: number
  goalsAchieved: string[]
}

export function yearStats(data: AppData, year: number): YearStats {
  const visits = Object.fromEntries(Object.entries(data.visits).filter(([d]) => inYear(d, year)))

  const byHabit = new Map<string, number>()
  let habitChecks = 0
  for (const [d, ids] of Object.entries(data.habitLog)) {
    if (!inYear(d, year)) continue
    habitChecks += ids.length
    for (const id of ids) byHabit.set(id, (byHabit.get(id) ?? 0) + 1)
  }
  let topHabit: YearStats['topHabit'] = null
  for (const h of data.habits) {
    const n = byHabit.get(h.id) ?? 0
    if (n > 0 && (!topHabit || n > topHabit.times)) topHabit = { name: h.name, emoji: h.emoji, times: n }
  }

  const archived = Object.entries(data.taskLog).filter(([d]) => inYear(d, year)).reduce((s, [, t]) => s + t.length, 0)
  const pendingArchive = data.tasks.filter((t) => t.done && t.completedOn && inYear(t.completedOn, year) && !(data.taskLog[t.completedOn] ?? []).includes(t.text)).length

  let diaryDays = 0
  let wordCount = 0
  let photos = 0
  const moods = new Map<Mood, number>()
  for (const [d, j] of Object.entries(data.journal)) {
    if (!inYear(d, year)) continue
    const w = words(j.note) + words(j.title ?? '') + j.gratitude.reduce((s, g) => s + words(g), 0)
    if (w > 0) diaryDays++
    wordCount += w
    photos += j.photos.length
    if (j.mood) moods.set(j.mood, (moods.get(j.mood) ?? 0) + 1)
  }
  const topMood = [...moods.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? null

  return {
    year,
    daysIn: Object.keys(visits).length,
    bestStreak: bestStreak(visits),
    habitChecks,
    topHabit,
    tasksDone: archived + pendingArchive,
    diaryDays,
    words: wordCount,
    photos,
    topMood,
    goalNotes: data.lifeGoals.reduce((s, g) => s + g.notes.filter((n) => inYear(n.day, year)).length, 0),
    goalsAchieved: data.lifeGoals.filter((g) => g.done && g.completedOn && inYear(g.completedOn, year)).map((g) => g.title),
  }
}
