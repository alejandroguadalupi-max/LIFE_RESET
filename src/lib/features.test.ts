import { describe, expect, it } from 'vitest'
import { badgeStates, levelInfo, newBadges, totalXp } from './achievements'
import { createInitialData, normalize, reducer, rollover } from './logic'
import { lastWeekReview, nextOccurrence, upcomingEvents } from './review'
import { dayScore } from './stats'

const T = '2026-12-14' // lunes

describe('propósitos del día', () => {
  it('máximo 3, cuentan como acción y entran en la puntuación', () => {
    let d = createInitialData(T)
    for (const t of ['a', 'b', 'c', 'd']) d = reducer(d, { type: 'ADD_INTENTION', text: t, today: T })
    expect(d.intentions[T]).toHaveLength(3)
    const id = d.intentions[T][0].id
    d = reducer(d, { type: 'TOGGLE_INTENTION', id, today: T })
    expect(d.activity[T]).toBe(1)
    expect(dayScore(d, T).parts.find((p) => p.key === 'intentions')).toMatchObject({ done: 1, total: 3 })
    d = reducer(d, { type: 'DELETE_INTENTION', id, today: T })
    expect(d.activity[T]).toBe(0)
  })
})

describe('sueño y respiración', () => {
  it('sueño redondea a media hora y suma actividad una sola vez', () => {
    let d = createInitialData(T)
    d = reducer(d, { type: 'SET_SLEEP', day: T, hours: 7.3, today: T })
    expect(d.sleep[T]).toBe(7.5)
    d = reducer(d, { type: 'SET_SLEEP', day: T, hours: 8, today: T })
    expect(d.activity[T]).toBe(1)
    d = reducer(d, { type: 'SET_SLEEP', day: T, hours: null, today: T })
    expect(d.sleep[T]).toBeUndefined()
    expect(d.activity[T]).toBe(0)
  })
  it('respiración suma minutos', () => {
    let d = reducer(createInitialData(T), { type: 'ADD_MINDFUL', minutes: 3, today: T })
    d = reducer(d, { type: 'ADD_MINDFUL', minutes: 1, today: T })
    expect(d.mindful[T]).toBe(4)
  })
})

describe('fechas importantes', () => {
  it('los anuales saltan al año siguiente si ya pasaron', () => {
    const e = { id: 'x', title: 'Cumple', emoji: '🎂', date: '1990-03-10', yearly: true }
    expect(nextOccurrence(e, T)).toBe('2027-03-10')
    expect(nextOccurrence({ ...e, date: '1990-12-20' }, T)).toBe('2026-12-20')
  })
  it('los puntuales pasados desaparecen y se ordenan por cercanía', () => {
    let d = createInitialData(T)
    d = reducer(d, { type: 'ADD_EVENT', event: { title: 'Viaje', emoji: '✈️', date: '2027-01-05', yearly: false } })
    d = reducer(d, { type: 'ADD_EVENT', event: { title: 'Pasado', emoji: '📅', date: '2026-01-01', yearly: false } })
    d = reducer(d, { type: 'ADD_EVENT', event: { title: 'Navidad', emoji: '🎄', date: '2000-12-25', yearly: true } })
    expect(upcomingEvents(d, T).map((x) => [x.event.title, x.daysLeft])).toEqual([
      ['Navidad', 11],
      ['Viaje', 22],
    ])
  })
})

describe('niveles y logros', () => {
  it('niveles crecientes', () => {
    expect(levelInfo(0)).toMatchObject({ level: 1, title: 'Semilla' })
    expect(levelInfo(100).level).toBe(2)
    expect(levelInfo(299).level).toBe(2)
    expect(levelInfo(300).level).toBe(3)
  })
  it('logros desde datos reales y se celebran una vez', () => {
    let d = { ...createInitialData(T), onboarded: true }
    expect(newBadges(d, T)).toHaveLength(0)
    const h = d.habits[0]
    d = reducer(d, { type: 'TOGGLE_HABIT', id: h.id, day: T, today: T })
    const ids = newBadges(d, T).map((b) => b.id)
    expect(ids).toContain('primer-paso')
    d = reducer(d, { type: 'MARK_BADGES', ids })
    expect(newBadges(d, T)).toHaveLength(0)
    expect(totalXp(d)).toBe(10 + ids.length * 50)
    expect(badgeStates(d, T).find((b) => b.id === 'habitos-10')).toMatchObject({ value: 1, target: 10, unlocked: false })
  })
})

describe('resumen semanal', () => {
  it('cuenta la semana pasada completa', () => {
    let d = createInitialData('2026-12-07')
    const h = d.habits[0]
    d = reducer(d, { type: 'TOGGLE_HABIT', id: h.id, day: '2026-12-07', today: '2026-12-07' })
    d = reducer(d, { type: 'SET_SLEEP', day: '2026-12-08', hours: 7, today: '2026-12-08' })
    const { last } = lastWeekReview(d, T)
    expect(last.days).toHaveLength(7)
    expect(last.activeDays).toBe(2)
    expect(last.sleepAvg).toBe(7)
  })
})

describe('historial y datos', () => {
  it('el historial de hábitos ya no se recorta', () => {
    const d = createInitialData('2020-01-01')
    const old = { ...d, habitLog: { '2020-01-01': [d.habits[0].id] } }
    expect(rollover(old, T).habitLog['2020-01-01']).toBeDefined()
  })
  it('normalize conserva lo nuevo y rellena lo que falta', () => {
    let d = createInitialData(T)
    d = reducer(d, { type: 'UPDATE_SETTINGS', patch: { theme: 'dark', accent: 'rosa', sleepGoal: 7.5 } })
    d = reducer(d, { type: 'ADD_INTENTION', text: 'Leer', today: T })
    const back = normalize(JSON.parse(JSON.stringify(d)))!
    expect(back.settings).toMatchObject({ theme: 'dark', accent: 'rosa', sleepGoal: 7.5 })
    expect(back.intentions[T][0].text).toBe('Leer')
    const { intentions, events, sleep, mindful, badges, ...old } = d
    void intentions, events, sleep, mindful, badges
    const legacy = normalize({ ...old, settings: { userName: 'X', waterGoal: 8, focusMinutes: 25, monthlyBudget: 0 } })!
    expect(legacy).toMatchObject({ intentions: {}, events: [], sleep: {}, mindful: {}, badges: [] })
    expect(legacy.settings.theme).toBe('system')
    expect(reducer(d, { type: 'UPDATE_SETTINGS', patch: { theme: 'neon' as never } }).settings.theme).toBe('dark')
  })
})
