import { describe, expect, it } from 'vitest'
import { createInitialData, reducer } from './logic'
import { eventsOn } from './review'
import { cleanNumber, multiplierFor, squareFor, type QuizReveal } from './social'
import { hookOf, STORIES } from './stories'
import { wrappedYear, yearStats } from './wrapped'
import { chunks } from '../views/dopamine/DopamineView'

describe('reto diario', () => {
  it('limpia los números como los escribe la gente', () => {
    expect(cleanNumber('1.500')).toBe('1.500') // ambiguo: lo resuelve el servidor
    expect(cleanNumber('1.500.000')).toBe('1500000')
    expect(cleanNumber('4,2')).toBe('4.2')
    expect(cleanNumber('1.234,5')).toBe('1234.5')
    expect(cleanNumber('42.195')).toBe('42.195')
    expect(cleanNumber('9.58')).toBe('9.58')
    expect(cleanNumber(' 206 ')).toBe('206')
    expect(cleanNumber('doscientos')).toBeNull()
    expect(cleanNumber('')).toBeNull()
  })
  it('multiplicador por racha', () => {
    expect([1, 2, 3, 6, 7, 29, 30].map(multiplierFor)).toEqual([1, 1, 1.2, 1.2, 1.5, 1.5, 2])
  })
  it('cuadraditos: acierto, cerca, fallo', () => {
    const r = (correct: boolean, points: number) => ({ correct, points }) as QuizReveal
    expect([r(true, 900), r(false, 300), r(false, 0)].map(squareFor).join('')).toBe('🟩🟨🟥')
  })
})

describe('historias', () => {
  it('todas tienen gancho y el gancho no dice quién es', () => {
    for (const s of STORIES) {
      const hook = hookOf(s)
      expect(hook, s.id).not.toBe(s.title)
      const surname = s.name.split(/\s+/).pop()!
      if (s.id !== 'estudio-redes') expect(hook.includes(surname), s.id).toBe(false)
    }
  })
  it('las historias largas de la comunidad se parten en trozos legibles', () => {
    const long = 'Frase número uno con bastante texto. '.repeat(20)
    const parts = chunks(`Primer párrafo corto.\n\n${long}`)
    expect(parts[0]).toBe('Primer párrafo corto.')
    expect(parts.length).toBeGreaterThan(2)
    expect(parts.every((p) => p.length <= 280)).toBe(true)
  })
})

describe('calendario', () => {
  it('las fechas anuales salen cada año y las puntuales solo su día', () => {
    let d = createInitialData('2026-12-14')
    d = reducer(d, { type: 'ADD_EVENT', event: { id: 'a', title: 'Cumple', emoji: '🎂', date: '1990-03-05', yearly: true } })
    d = reducer(d, { type: 'ADD_EVENT', event: { id: 'b', title: 'Viaje', emoji: '✈️', date: '2027-03-05', yearly: false } })
    expect(eventsOn(d, '2027-03-05').map((e) => e.id).sort()).toEqual(['a', 'b'])
    expect(eventsOn(d, '2028-03-05').map((e) => e.id)).toEqual(['a'])
    expect(eventsOn(d, '1989-03-05')).toEqual([]) // antes de nacer, no
  })
})

describe('resumen del año', () => {
  it('se puede ver del 31 de diciembre al 31 de enero', () => {
    expect(wrappedYear('2026-12-30')).toBeNull()
    expect(wrappedYear('2026-12-31')).toBe(2026)
    expect(wrappedYear('2027-01-15')).toBe(2026)
    expect(wrappedYear('2027-02-01')).toBeNull()
  })
  it('cuenta solo lo de ese año', () => {
    const d = createInitialData('2026-12-20')
    const h = d.habits[0]
    d.visits = { '2025-12-31': 1, '2026-12-18': 1, '2026-12-19': 1, '2026-12-20': 1 }
    d.habitLog = { '2025-12-31': [h.id], '2026-12-19': [h.id], '2026-12-20': [h.id] }
    d.taskLog = { '2026-12-19': ['a', 'b'], '2025-06-01': ['z'] }
    d.journal['2026-12-19'] = { mood: 4, title: 'Buen día', gratitude: ['sol', '', ''], note: 'Hoy he corrido', photos: ['p1'] }
    d.journal['2026-12-18'] = { mood: 4, gratitude: ['', '', ''], note: '', photos: [] }
    const s = yearStats(d, 2026)
    expect(s.daysIn).toBe(3)
    expect(s.bestStreak).toBe(3)
    expect(s.habitChecks).toBe(2)
    expect(s.topHabit?.name).toBe(h.name)
    expect(s.tasksDone).toBe(2)
    expect(s.diaryDays).toBe(1)
    expect(s.words).toBe(6)
    expect(s.photos).toBe(1)
    expect(s.topMood).toBe(4)
  })
})
