import { addDays, diffDays } from './date'
import { isDone, isDue } from './stats'
import type { AppData, DateKey } from './types'

/** Todo lo que pasó un día, para el historial del diario. */
export function daySummary(data: AppData, day: DateKey) {
  const due = data.habits.filter((h) => isDue(h, day))
  const habitsDone = due.filter((h) => isDone(data, h, day))
  // Hábitos ya borrados que se completaron ese día no aparecen (no sabemos su nombre).
  const tasksDone = [...(data.taskLog[day] ?? []), ...data.tasks.filter((t) => t.done && t.completedOn === day).map((t) => t.text)]
  const j = data.journal[day]
  return {
    day,
    habitsDue: due.length,
    habitsDone,
    habitsMissed: due.filter((h) => !isDone(data, h, day)),
    tasksDone,
    mood: j?.mood,
    note: j?.note ?? '',
    gratitude: (j?.gratitude ?? []).filter((g) => g.trim()),
    photo: j?.photo,
    water: data.water[day] ?? 0,
    sleep: data.sleep[day],
    focus: data.focus[day] ?? 0,
    mindful: data.mindful[day] ?? 0,
    noSpend: data.noSpend.includes(day),
    actions: data.activity[day] ?? 0,
  }
}

export type DaySummary = ReturnType<typeof daySummary>

/** Días con algo que contar (diario, foto, hábitos o cualquier acción), del más reciente al más antiguo. */
export function daysWithContent(data: AppData, today: DateKey): DateKey[] {
  const set = new Set<DateKey>()
  for (const [d, j] of Object.entries(data.journal)) if (j.note.trim() || j.photo || j.mood || j.gratitude.some((g) => g.trim())) set.add(d)
  for (const [d, n] of Object.entries(data.activity)) if (n > 0) set.add(d)
  for (const [d, ids] of Object.entries(data.habitLog)) if (ids.length) set.add(d)
  return [...set].filter((d) => d <= today).sort((a, b) => (a < b ? 1 : -1))
}

/** "Tal día como hoy": entradas de hace 1 semana, 1 mes o 1 año con texto o foto. */
export function memories(data: AppData, today: DateKey) {
  const [y, m, d] = today.split('-').map(Number)
  const pad = (n: number) => String(n).padStart(2, '0')
  const monthAgo = (() => {
    const dt = new Date(y, m - 2, d)
    return dt.getDate() === d ? `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(d)}` : null
  })()
  const candidates: { day: DateKey | null; label: string }[] = [
    { day: `${y - 1}-${pad(m)}-${pad(d)}`, label: 'Hace un año' },
    { day: monthAgo, label: 'Hace un mes' },
    { day: addDays(today, -7), label: 'Hace una semana' },
  ]
  return candidates
    .filter((c): c is { day: DateKey; label: string } => !!c.day)
    .filter((c) => {
      const j = data.journal[c.day]
      return j && (j.note.trim() || j.photo)
    })
}

export const daysAgo = (day: DateKey, today: DateKey) => diffDays(day, today)
