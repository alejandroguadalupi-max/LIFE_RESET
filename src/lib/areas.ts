import type { AreaId } from './types'

export const AREAS: { id: AreaId; label: string; emoji: string }[] = [
  { id: 'salud', label: 'Salud', emoji: '💪' },
  { id: 'mente', label: 'Mente', emoji: '🧠' },
  { id: 'relaciones', label: 'Relaciones', emoji: '❤️' },
  { id: 'carrera', label: 'Carrera', emoji: '💼' },
  { id: 'finanzas', label: 'Finanzas', emoji: '💰' },
  { id: 'ocio', label: 'Ocio y viajes', emoji: '🌴' },
]

export const areaOf = (id: AreaId) => AREAS.find((a) => a.id === id) ?? AREAS[1]

export const MOODS: { value: 1 | 2 | 3 | 4 | 5; emoji: string; label: string }[] = [
  { value: 1, emoji: '😞', label: 'Mal' },
  { value: 2, emoji: '😕', label: 'Regular' },
  { value: 3, emoji: '😐', label: 'Normal' },
  { value: 4, emoji: '🙂', label: 'Bien' },
  { value: 5, emoji: '😄', label: 'Genial' },
]

export const HABIT_EMOJIS = ['💧', '📖', '🏃', '😴', '📵', '🧘', '🥗', '💪', '🚶', '✍️', '🎯', '🧠', '🌞', '🛏️', '🦷', '💊', '🎸', '🗣️', '💰', '🧹', '🌱', '☕', '🚭', '❤️']
