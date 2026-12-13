import type { TxType } from './types'

export interface Category {
  id: string
  label: string
  emoji: string
}

export const EXPENSE_CATEGORIES: Category[] = [
  { id: 'super', label: 'Supermercado', emoji: '🛒' },
  { id: 'comer', label: 'Comer fuera', emoji: '🍽️' },
  { id: 'casa', label: 'Casa', emoji: '🏠' },
  { id: 'transporte', label: 'Transporte', emoji: '🚗' },
  { id: 'ocio', label: 'Ocio', emoji: '🎉' },
  { id: 'compras', label: 'Compras', emoji: '🛍️' },
  { id: 'salud', label: 'Salud', emoji: '💊' },
  { id: 'suscripciones', label: 'Suscripciones', emoji: '📱' },
  { id: 'formacion', label: 'Formación', emoji: '📚' },
  { id: 'regalos', label: 'Regalos', emoji: '🎁' },
  { id: 'viajes', label: 'Viajes', emoji: '✈️' },
  { id: 'otros', label: 'Otros', emoji: '📦' },
]

export const INCOME_CATEGORIES: Category[] = [
  { id: 'nomina', label: 'Nómina', emoji: '💼' },
  { id: 'extra', label: 'Extra', emoji: '💸' },
  { id: 'ventas', label: 'Ventas', emoji: '🏷️' },
  { id: 'regalo', label: 'Regalo', emoji: '🎁' },
  { id: 'otros', label: 'Otros', emoji: '📦' },
]

export function categoriesFor(type: TxType) {
  return type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
}

export function categoryOf(type: TxType, id: string): Category {
  const list = categoriesFor(type)
  return list.find((c) => c.id === id) ?? list[list.length - 1]
}

const fmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
const fmtWhole = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

/** Céntimos → "12,50 €". */
export const formatMoney = (cents: number) => fmt.format(cents / 100)

/** Céntimos → "12 €" si es entero, si no "12,50 €". */
export const formatMoneyShort = (cents: number) => (cents % 100 === 0 ? fmtWhole : fmt).format(cents / 100)

/** "12,50" / "12.5" / "1.250,00 €" → céntimos. null si no es un importe positivo válido. */
export function parseAmount(input: string): number | null {
  const s = input
    .replace(/[\s€]/g, '')
    .replace(/\.(?=\d{3}(?:\D|$))/g, '')
    .replace(',', '.')
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return null
  const n = Math.round(Number(s) * 100)
  return n > 0 && n < 100_000_000_00 ? n : null
}
