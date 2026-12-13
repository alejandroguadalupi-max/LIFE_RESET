import { addDays, dow, monthOf, WEEKDAY_NAMES } from './date'
import { HABIT_HISTORY_DAYS } from './logic'
import { formatMoneyShort } from './money'
import type { AppData, DateKey, Habit, MonthKey } from './types'

/* ---------- Hábitos ---------- */

export const isDue = (h: Habit, day: DateKey) => h.createdOn <= day && h.days.includes(dow(day))
export const isDone = (data: AppData, h: Habit, day: DateKey) => (data.habitLog[day] ?? []).includes(h.id)
export const dueHabits = (data: AppData, day: DateKey) => data.habits.filter((h) => isDue(h, day))

/** Hábitos que tocaban y cuántos se hicieron ese día. */
export function habitDay(data: AppData, day: DateKey) {
  const due = dueHabits(data, day)
  return { due: due.length, done: due.filter((h) => isDone(data, h, day)).length }
}

/** Racha actual de un hábito: días que tocaban, seguidos y cumplidos. Hoy sin hacer no rompe la racha. */
export function habitStreak(data: AppData, h: Habit, today: DateKey): number {
  let streak = 0
  let day = today
  for (let i = 0; i < HABIT_HISTORY_DAYS && day >= h.createdOn; i++, day = addDays(day, -1)) {
    if (!isDue(h, day)) continue
    if (isDone(data, h, day)) streak++
    else if (day !== today) break
  }
  return streak
}

export function habitBestStreak(data: AppData, h: Habit, today: DateKey): number {
  const start = h.createdOn > addDays(today, -HABIT_HISTORY_DAYS) ? h.createdOn : addDays(today, -HABIT_HISTORY_DAYS)
  let best = 0
  let run = 0
  for (let day = start; day <= today; day = addDays(day, 1)) {
    if (!isDue(h, day)) continue
    if (isDone(data, h, day)) best = Math.max(best, ++run)
    else if (day !== today) run = 0
  }
  return best
}

/** % de cumplimiento en los últimos `days` días. Hoy solo cuenta si ya está hecho. */
export function habitRate(data: AppData, h: Habit, today: DateKey, days = 30) {
  let due = 0
  let done = 0
  for (let i = 0; i < days; i++) {
    const day = addDays(today, -i)
    if (!isDue(h, day)) continue
    const d = isDone(data, h, day)
    if (day === today && !d) continue
    due++
    if (d) done++
  }
  return { due, done, rate: due ? done / due : 0 }
}

export function totalHabitCompletions(data: AppData) {
  return Object.values(data.habitLog).reduce((n, ids) => n + ids.length, 0)
}

/* ---------- Racha de uso ---------- */

/** Días seguidos con al menos una acción. Si hoy aún no hay actividad, la racha de ayer sigue viva. */
export function computeStreak(activity: Record<DateKey, number>, today: DateKey): number {
  let day = (activity[today] ?? 0) > 0 ? today : addDays(today, -1)
  let streak = 0
  while ((activity[day] ?? 0) > 0) {
    streak++
    day = addDays(day, -1)
  }
  return streak
}

export function bestStreak(activity: Record<DateKey, number>): number {
  const days = Object.keys(activity)
    .filter((d) => activity[d] > 0)
    .sort()
  let best = 0
  let run = 0
  let prev = ''
  for (const d of days) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

/* ---------- Puntuación del día ---------- */

export interface ScorePart {
  key: 'habits' | 'tasks' | 'diary'
  label: string
  done: number
  total: number
}

/**
 * "Tu día": media de las partes que aplican hoy (hábitos que tocan, tareas si hay,
 * diario). Todo sale de datos reales.
 */
export function dayScore(data: AppData, day: DateKey) {
  const parts: ScorePart[] = []
  const h = habitDay(data, day)
  if (h.due) parts.push({ key: 'habits', label: 'Hábitos', done: h.done, total: h.due })
  const tasksToday = data.tasks.filter((t) => !t.done || t.completedOn === day)
  if (tasksToday.length) parts.push({ key: 'tasks', label: 'Tareas', done: tasksToday.filter((t) => t.done).length, total: tasksToday.length })
  const j = data.journal[day]
  parts.push({ key: 'diary', label: 'Diario', done: j?.mood || j?.note.trim() ? 1 : 0, total: 1 })
  const score = parts.reduce((s, p) => s + p.done / p.total, 0) / parts.length
  return { score, parts }
}

/* ---------- Finanzas ---------- */

export function monthSummary(data: AppData, month: MonthKey) {
  const txs = data.transactions.filter((t) => monthOf(t.date) === month)
  let income = 0
  let expense = 0
  const byCat = new Map<string, number>()
  for (const t of txs) {
    if (t.type === 'income') income += t.amount
    else {
      expense += t.amount
      byCat.set(t.category, (byCat.get(t.category) ?? 0) + t.amount)
    }
  }
  const categories = [...byCat.entries()].map(([id, amount]) => ({ id, amount })).sort((a, b) => b.amount - a.amount)
  return { txs, income, expense, balance: income - expense, categories }
}

export function spentOn(data: AppData, day: DateKey) {
  return data.transactions.filter((t) => t.type === 'expense' && t.date === day).reduce((s, t) => s + t.amount, 0)
}

/* ---------- Descubrimientos ---------- */

export interface Insight {
  emoji: string
  text: string
}

/** Frases calculadas a partir de los datos del usuario. Solo aparecen si hay datos suficientes. */
export function insights(data: AppData, today: DateKey): Insight[] {
  const out: Insight[] = []

  // Racha de hábito más larga ahora mismo.
  const streaks = data.habits.map((h) => ({ h, s: habitStreak(data, h, today) })).sort((a, b) => b.s - a.s)
  if (streaks[0] && streaks[0].s >= 3) out.push({ emoji: '🔥', text: `${streaks[0].h.emoji} ${streaks[0].h.name}: ${streaks[0].s} veces seguidas. ¡No rompas la cadena!` })

  // Ánimo y hábitos.
  const good: number[] = []
  const rest: number[] = []
  for (let i = 1; i <= 60; i++) {
    const day = addDays(today, -i)
    const mood = data.journal[day]?.mood
    const r = habitDay(data, day)
    if (!mood || !r.due) continue
    ;(mood >= 4 ? good : rest).push(r.done / r.due)
  }
  if (good.length >= 3 && rest.length >= 3) {
    const avg = (a: number[]) => Math.round((a.reduce((s, x) => s + x, 0) / a.length) * 100)
    const g = avg(good)
    const r = avg(rest)
    if (Math.abs(g - r) >= 10) {
      out.push({
        emoji: g > r ? '😊' : '🧩',
        text: g > r ? `Los días que te sientes bien cumples un ${g}% de tus hábitos, frente a un ${r}% el resto.` : `Curioso: en tus días bajos cumples más hábitos (${r}%) que en los buenos (${g}%).`,
      })
    }
  }

  // Día de la semana más activo.
  const byDow = Array(7).fill(0)
  let activeDays = 0
  for (let i = 0; i < 56; i++) {
    const day = addDays(today, -i)
    const a = data.activity[day] ?? 0
    if (a > 0) activeDays++
    byDow[dow(day)] += a
  }
  if (activeDays >= 14) {
    const best = byDow.indexOf(Math.max(...byDow))
    out.push({ emoji: '🗓️', text: `Tu día más productivo suele ser el ${WEEKDAY_NAMES[best]}.` })
  }

  // Dinero: días sin gastar y caprichos evitados.
  const month = monthOf(today)
  const noSpend = data.noSpend.filter((d) => monthOf(d) === month).length
  if (noSpend >= 2) out.push({ emoji: '🧘', text: `Llevas ${noSpend} días sin gastar este mes. Cada uno cuenta.` })
  const resisted = data.wishes.filter((w) => w.status === 'skipped').reduce((s, w) => s + w.price, 0)
  if (resisted > 0) out.push({ emoji: '🛡️', text: `Has evitado ${formatMoneyShort(resisted)} en caprichos gracias a la regla de la espera.` })

  // Redes sociales: últimos 7 días frente a los 7 anteriores.
  const socialAvg = (from: number, to: number) => {
    const xs: number[] = []
    for (let i = from; i <= to; i++) {
      const v = data.social[addDays(today, -i)]
      if (v !== undefined) xs.push(v)
    }
    return xs.length >= 3 ? xs.reduce((s, x) => s + x, 0) / xs.length : null
  }
  const sNow = socialAvg(0, 6)
  const sPrev = socialAvg(7, 13)
  if (sNow !== null && sPrev !== null && Math.abs(sNow - sPrev) >= 5) {
    const diff = Math.round(Math.abs(sNow - sPrev))
    out.push(
      sNow < sPrev
        ? { emoji: '📵', text: `Esta semana usas las redes ${diff} minutos menos al día que la anterior. Son ${String(Math.round((diff * 7) / 6) / 10).replace('.', ',')} horas de vida recuperadas.` }
        : { emoji: '📱', text: `Esta semana usas las redes ${diff} minutos más al día que la anterior. Mañana es buen día para darle la vuelta.` },
    )
  }

  return out
}
