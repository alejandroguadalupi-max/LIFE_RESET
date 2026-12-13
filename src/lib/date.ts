import type { DateKey, MonthKey } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

export const WEEKDAY_LETTERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
export const WEEKDAY_NAMES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function toKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function todayKey(): DateKey {
  return toKey(new Date())
}

export function fromKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

/** Días de a hasta b (b - a). */
export function diffDays(a: DateKey, b: DateKey): number {
  return Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000)
}

/** Día de la semana: 0 = lunes … 6 = domingo. */
export function dow(key: DateKey): number {
  return (fromKey(key).getDay() + 6) % 7
}

/** Lunes de la semana del día indicado. */
export function weekStart(key: DateKey): DateKey {
  return addDays(key, -dow(key))
}

export function weekDays(key: DateKey): DateKey[] {
  const start = weekStart(key)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export const monthOf = (key: DateKey): MonthKey => key.slice(0, 7)

export function addMonths(m: MonthKey, n: number): MonthKey {
  const [y, mo] = m.split('-').map(Number)
  const d = new Date(y, mo - 1 + n, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

export function daysInMonth(m: MonthKey): DateKey[] {
  const [y, mo] = m.split('-').map(Number)
  const n = new Date(y, mo, 0).getDate()
  return Array.from({ length: n }, (_, i) => `${m}-${pad(i + 1)}`)
}

export function formatMonth(m: MonthKey): string {
  const [y, mo] = m.split('-').map(Number)
  return cap(new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(new Date(y, mo - 1, 1)))
}

export function monthName(m: MonthKey): string {
  const [y, mo] = m.split('-').map(Number)
  return new Intl.DateTimeFormat('es-ES', { month: 'long' }).format(new Date(y, mo - 1, 1))
}

export function greeting(now: Date): string {
  const h = now.getHours()
  if (h >= 6 && h < 14) return 'Buenos días'
  if (h >= 14 && h < 21) return 'Buenas tardes'
  return 'Buenas noches'
}

export function formatLongDate(now: Date): string {
  return cap(new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }).format(now))
}

export function formatShort(key: DateKey): string {
  return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }).format(fromKey(key)).replace('.', '')
}

/** "Hoy", "Ayer" o "Lunes, 7 dic". */
export function formatDay(key: DateKey, today: DateKey): string {
  const diff = diffDays(key, today)
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Ayer'
  return cap(new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'short' }).format(fromKey(key)).replace('.', ''))
}

export function dayOfYear(now: Date): number {
  const start = new Date(now.getFullYear(), 0, 0)
  return Math.floor((now.getTime() - start.getTime()) / 86_400_000)
}
