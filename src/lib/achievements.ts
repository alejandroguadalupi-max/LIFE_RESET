import { addDays } from './date'
import { hasWriting } from './daylog'
import { bestStreak, habitDay, totalHabitCompletions } from './stats'
import type { AppData, DateKey } from './types'

/* ---------- Logros ---------- */

export interface Badge {
  id: string
  emoji: string
  title: string
  text: string
  /** [actual, objetivo] */
  progress: (d: AppData, today: DateKey) => [number, number]
}

const count = (rec: Record<string, number>, pred: (v: number, day: string) => boolean) => Object.entries(rec).filter(([day, v]) => pred(v, day)).length
const sum = (rec: Record<string, number>) => Object.values(rec).reduce((s, n) => s + n, 0)

/** Días con todos los hábitos que tocaban hechos. */
function perfectHabitDays(d: AppData): DateKey[] {
  return Object.keys(d.habitLog)
    .filter((day) => {
      const r = habitDay(d, day)
      return r.due > 0 && r.done === r.due
    })
    .sort()
}

function longestRun(days: DateKey[]) {
  let best = 0
  let run = 0
  let prev = ''
  for (const day of days) {
    run = prev && addDays(prev, 1) === day ? run + 1 : 1
    best = Math.max(best, run)
    prev = day
  }
  return best
}

export const BADGES: Badge[] = [
  { id: 'primer-paso', emoji: '👣', title: 'Primer paso', text: 'Haz tu primera acción', progress: (d) => [Math.min(1, sum(d.activity)), 1] },
  { id: 'racha-3', emoji: '🔥', title: 'Calentando', text: '3 días seguidos activo', progress: (d) => [bestStreak(d.activity), 3] },
  { id: 'racha-7', emoji: '⚡', title: 'Una semana entera', text: '7 días seguidos activo', progress: (d) => [bestStreak(d.activity), 7] },
  { id: 'racha-30', emoji: '🌕', title: 'Mes imparable', text: '30 días seguidos activo', progress: (d) => [bestStreak(d.activity), 30] },
  { id: 'racha-100', emoji: '💎', title: 'Club de los 100', text: '100 días seguidos activo', progress: (d) => [bestStreak(d.activity), 100] },
  { id: 'habitos-10', emoji: '🌱', title: 'Echando raíces', text: 'Completa 10 hábitos', progress: (d) => [totalHabitCompletions(d), 10] },
  { id: 'habitos-100', emoji: '🌳', title: 'Árbol fuerte', text: 'Completa 100 hábitos', progress: (d) => [totalHabitCompletions(d), 100] },
  { id: 'habitos-500', emoji: '🏔️', title: 'Cima', text: 'Completa 500 hábitos', progress: (d) => [totalHabitCompletions(d), 500] },
  { id: 'dia-perfecto', emoji: '🌟', title: 'Día perfecto', text: 'Todos tus hábitos de un día', progress: (d) => [Math.min(1, perfectHabitDays(d).length), 1] },
  { id: 'semana-perfecta', emoji: '👑', title: 'Semana perfecta', text: '7 días seguidos con todos tus hábitos', progress: (d) => [longestRun(perfectHabitDays(d)), 7] },
  { id: 'diario-1', emoji: '✍️', title: 'Querido diario', text: 'Cuenta cómo fue tu día', progress: (d) => [Math.min(1, diaryDays(d)), 1] },
  { id: 'diario-30', emoji: '📚', title: 'Tu propia historia', text: 'Escribe tu diario 30 días', progress: (d) => [diaryDays(d), 30] },
  { id: 'foto-1', emoji: '📸', title: 'Un recuerdo', text: 'Sube la foto de un día', progress: (d) => [Math.min(1, photoDays(d)), 1] },
  { id: 'fotos-30', emoji: '🎞️', title: 'Álbum de tu vida', text: '30 días con foto', progress: (d) => [photoDays(d), 30] },
  { id: 'proposito-semana', emoji: '🎯', title: 'Semana con rumbo', text: 'Cumple tus propósitos de una semana', progress: (d) => [Math.min(1, fullGoalWeeks(d)), 1] },
  { id: 'animo-30', emoji: '🌈', title: 'Te escuchas', text: 'Registra tu ánimo 30 días', progress: (d) => [Object.values(d.journal).filter((j) => j.mood).length, 30] },
  { id: 'diario-7', emoji: '📔', title: 'Una semana escrita', text: 'Escribe en tu diario 7 días', progress: (d) => [diaryDays(d), 7] },
  { id: 'meta-vida', emoji: '🏆', title: 'Sueño cumplido', text: 'Completa una meta de vida', progress: (d) => [Math.min(1, d.lifeGoals.filter((g) => g.done).length), 1] },
  { id: 'hucha', emoji: '🐷', title: 'Hucha llena', text: 'Completa una hucha de ahorro', progress: (d) => [Math.min(1, d.savings.filter((s) => s.saved >= s.target).length), 1] },
  { id: 'sin-gastos-7', emoji: '🧘‍♀️', title: 'Cartera zen', text: '7 días sin gastar', progress: (d) => [d.noSpend.length, 7] },
  { id: 'deseo-resistido', emoji: '🛡️', title: 'Voluntad de hierro', text: 'Descarta un capricho tras esperar', progress: (d) => [Math.min(1, d.wishes.filter((w) => w.status === 'skipped').length), 1] },
  { id: 'impulso-1', emoji: '🧠', title: 'Tú mandas', text: 'Vence tus ganas de abrir redes', progress: (d) => [Math.min(1, sum(d.urges)), 1] },
  { id: 'impulsos-25', emoji: '🦾', title: 'Cerebro blindado', text: 'Vence 25 impulsos de scroll', progress: (d) => [sum(d.urges), 25] },
  { id: 'historias-7', emoji: '📖', title: 'Inspiración diaria', text: 'Lee 7 historias de superación', progress: (d) => [Object.keys(d.stories).length, 7] },
  { id: 'redes-meta-7', emoji: '📵', title: 'Menos scroll, más vida', text: '7 días dentro de tu límite de redes', progress: (d) => [count(d.social, (v) => v <= d.settings.socialGoal), 7] },
]

const diaryDays = (d: AppData) => Object.values(d.journal).filter(hasWriting).length
const photoDays = (d: AppData) => Object.values(d.journal).filter((j) => j.photos.length > 0).length
/** Semanas pasadas con 3 propósitos cumplidos (o la actual si ya están todos). */
function fullGoalWeeks(d: AppData) {
  const past = Object.values(d.goalLog).filter((list) => list.length >= 3).length
  const now = d.goals.length >= 3 && d.goals.every((g) => g.done) ? 1 : 0
  return past + now
}

export function badgeStates(data: AppData, today: DateKey) {
  return BADGES.map((b) => {
    const [value, target] = b.progress(data, today)
    return { ...b, value: Math.min(value, target), target, unlocked: value >= target }
  })
}

/** Logros conseguidos que aún no se han celebrado. */
export function newBadges(data: AppData, today: DateKey) {
  return badgeStates(data, today).filter((b) => b.unlocked && !data.badges.includes(b.id))
}
