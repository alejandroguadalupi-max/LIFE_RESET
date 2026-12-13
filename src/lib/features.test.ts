import { describe, expect, it } from 'vitest'
import { badgeStates, newBadges } from './achievements'
import { addDays } from './date'
import { createInitialData, MAX_PHOTOS, normalize, reducer, rollover } from './logic'
import { last7Review, nextOccurrence, upcomingEvents } from './review'
import { dayScore } from './stats'
import { daySummary, daysWithContent, memories, searchJournal, writingStreak } from './daylog'
import { STORIES, storyOfTheDay } from './stories'

const T = '2026-12-14' // lunes

describe('propósitos del día', () => {
  it('máximo 3, cuentan como acción y entran en la puntuación', () => {
    let d = createInitialData(T)
    for (const t of ['a', 'b', 'c', 'd']) d = reducer(d, { type: 'ADD_INTENTION', text: t, today: T })
    expect(d.intentions[T]).toHaveLength(3)
    const id = d.intentions[T][0].id
    d = reducer(d, { type: 'TOGGLE_INTENTION', id, today: T })
    expect(d.activity[T]).toBe(1)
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
  it('logros desde datos reales y se celebran una vez', () => {
    let d = { ...createInitialData(T), onboarded: true }
    expect(newBadges(d, T)).toHaveLength(0)
    const h = d.habits[0]
    d = reducer(d, { type: 'TOGGLE_HABIT', id: h.id, day: T, today: T })
    const ids = newBadges(d, T).map((b) => b.id)
    expect(ids).toContain('primer-paso')
    d = reducer(d, { type: 'MARK_BADGES', ids })
    expect(newBadges(d, T)).toHaveLength(0)
    expect(badgeStates(d, T).find((b) => b.id === 'habitos-10')).toMatchObject({ value: 1, target: 10, unlocked: false })
  })
})

describe('resumen de 7 días', () => {
  it('compara los últimos 7 días con los anteriores', () => {
    let d = createInitialData('2026-12-01')
    const h = d.habits[0]
    d = reducer(d, { type: 'TOGGLE_HABIT', id: h.id, day: '2026-12-07', today: '2026-12-07' })
    d = reducer(d, { type: 'SET_SOCIAL', day: '2026-12-08', minutes: 40, today: '2026-12-08' })
    d = reducer(d, { type: 'SET_SOCIAL', day: '2026-12-09', minutes: 80, today: '2026-12-09' })
    d = reducer(d, { type: 'SET_JOURNAL', day: '2026-12-10', title: 'Un buen día' })
    const { cur, prev } = last7Review(d, '2026-12-13')
    expect(cur.days).toHaveLength(7)
    expect(cur.days[0]).toBe('2026-12-07')
    expect(cur.socialAvg).toBe(60)
    expect(cur.diaryDays).toBe(1)
    expect(prev.days.at(-1)).toBe('2026-12-06')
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

describe('diario e historial', () => {
  it('la puntuación del día es hábitos + tareas + diario', () => {
    let d = createInitialData(T)
    expect(dayScore(d, T).parts.map((p) => p.key)).toEqual(['habits', 'diary'])
    d = reducer(d, { type: 'SET_JOURNAL', day: T, note: 'Buen día' })
    expect(dayScore(d, T).parts.find((p) => p.key === 'diary')?.done).toBe(1)
    expect(d.activity[T]).toBe(1)
    d = reducer(d, { type: 'SET_JOURNAL', day: T, note: 'Buen día, de verdad' })
    expect(d.activity[T]).toBe(1)
  })
  it('las tareas hechas pasan al historial al cambiar de día y salen en el resumen', () => {
    let d = createInitialData('2026-12-13')
    d = reducer(d, { type: 'ADD_TASK', text: 'Comprar pan', important: false })
    d = reducer(d, { type: 'TOGGLE_TASK', id: d.tasks[0].id, today: '2026-12-13' })
    d = rollover(d, T)
    expect(d.tasks).toHaveLength(0)
    expect(daySummary(d, '2026-12-13').tasksDone).toEqual(['Comprar pan'])
    expect(daysWithContent(d, T)).toContain('2026-12-13')
  })
  it('los propósitos cumplidos de la semana pasada se guardan', () => {
    let d = createInitialData('2026-12-10')
    d = reducer(d, { type: 'ADD_GOAL', text: 'Leer un libro' })
    d = reducer(d, { type: 'TOGGLE_GOAL', id: d.goals[0].id, today: '2026-12-10' })
    d = rollover(d, T)
    expect(d.goals).toHaveLength(0)
    expect(d.goalLog['2026-12-07']).toEqual(['Leer un libro'])
  })
  it('varias fotos por día, portada y recuerdos', () => {
    let d = createInitialData(T)
    d = reducer(d, { type: 'ADD_PHOTO', day: '2025-12-14', photo: 'p1', today: T })
    d = reducer(d, { type: 'ADD_PHOTO', day: '2025-12-14', photo: 'p2', today: T })
    expect(d.journal['2025-12-14'].photos).toEqual(['p1', 'p2'])
    expect(d.activity['2025-12-14']).toBe(1)
    expect(memories(d, T).map((m) => m.label)).toEqual(['Hace un año'])
    d = reducer(d, { type: 'SET_COVER', day: '2025-12-14', photo: 'p2' })
    expect(d.journal['2025-12-14'].photos).toEqual(['p2', 'p1'])
    for (let i = 3; i <= 9; i++) d = reducer(d, { type: 'ADD_PHOTO', day: '2025-12-14', photo: `p${i}`, today: T })
    expect(d.journal['2025-12-14'].photos).toHaveLength(MAX_PHOTOS)
    d = reducer(d, { type: 'ADD_PHOTO', day: '2099-01-01', photo: 'x', today: T })
    expect(d.journal['2099-01-01']).toBeUndefined()
    for (const p of [...d.journal['2025-12-14'].photos]) d = reducer(d, { type: 'REMOVE_PHOTO', day: '2025-12-14', photo: p })
    expect(d.journal['2025-12-14'].photos).toEqual([])
    expect(d.activity['2025-12-14']).toBe(0)
  })
  it('las fotos antiguas (una por día) se migran', () => {
    const d = createInitialData(T)
    const old = normalize({ ...d, journal: { [T]: { gratitude: [], note: 'hola', photo: 'viejo' } } })!
    expect(old.journal[T].photos).toEqual(['viejo'])
  })
  it('titular, racha y búsqueda del diario', () => {
    let d = createInitialData(T)
    d = reducer(d, { type: 'SET_JOURNAL', day: addDays(T, -1), title: 'Cumpleaños de Lucía' })
    d = reducer(d, { type: 'SET_JOURNAL', day: addDays(T, -2), note: 'Paseo por el río' })
    expect(writingStreak(d, T)).toBe(2)
    d = reducer(d, { type: 'SET_JOURNAL', day: T, note: 'Hoy escribo' })
    expect(writingStreak(d, T)).toBe(3)
    expect(searchJournal(d, 'rio', T)).toEqual([addDays(T, -2)])
    expect(searchJournal(d, 'LUCÍA', T)).toEqual([addDays(T, -1)])
    expect(d.activity[addDays(T, -1)]).toBe(1)
  })
  it('los hábitos siempre son diarios', () => {
    const d = reducer(createInitialData(T), { type: 'ADD_HABIT', name: 'Gym', emoji: '🏋️', days: [0, 2], today: T })
    expect(d.habits.at(-1)!.days).toHaveLength(7)
    const old = normalize({ ...d, habits: [{ ...d.habits[0], days: [1] }] })!
    expect(old.habits[0].days).toHaveLength(7)
  })
})

describe('dinero', () => {
  it('días sin gastar y deseos', () => {
    let d = createInitialData(T)
    d = reducer(d, { type: 'TOGGLE_NO_SPEND', day: T, today: T })
    d = reducer(d, { type: 'TOGGLE_NO_SPEND', day: '2026-12-20', today: T })
    expect(d.noSpend).toEqual([T])
    d = reducer(d, { type: 'ADD_WISH', name: 'Zapatillas', emoji: '👟', price: 8000, waitDays: 7, today: T })
    d = reducer(d, { type: 'DECIDE_WISH', id: d.wishes[0].id, status: 'skipped', today: T })
    expect(d.wishes[0]).toMatchObject({ status: 'skipped', decidedOn: T })
    expect(d.activity[T]).toBe(2)
    const back = normalize(JSON.parse(JSON.stringify(d)))!
    expect(back.wishes[0].price).toBe(8000)
    expect(back.noSpend).toEqual([T])
  })
})

describe('dopamina', () => {
  it('historias: ids únicos, una por día y cambia al día siguiente', () => {
    expect(new Set(STORIES.map((x) => x.id)).size).toBe(STORIES.length)
    expect(storyOfTheDay(T).id).toBe(storyOfTheDay(T).id)
    expect(storyOfTheDay('2026-12-15').id).not.toBe(storyOfTheDay(T).id)
    for (const x of STORIES) expect(x.story.length && x.lesson && x.challenge && x.source).toBeTruthy()
  })

  it('leer la historia cuenta una vez al día', () => {
    let d = createInitialData(T)
    d = reducer(d, { type: 'READ_STORY', id: 'rowling', today: T })
    d = reducer(d, { type: 'READ_STORY', id: 'jordan', today: T })
    expect(d.stories[T]).toBe('rowling')
    expect(d.activity[T]).toBe(1)
  })

  it('impulsos vencidos y tiempo en redes', () => {
    let d = createInitialData(T)
    d = reducer(d, { type: 'ADD_URGE', today: T })
    d = reducer(d, { type: 'ADD_URGE', today: T })
    expect(d.urges[T]).toBe(2)
    d = reducer(d, { type: 'SET_SOCIAL', day: T, minutes: 45, today: T })
    d = reducer(d, { type: 'SET_SOCIAL', day: T, minutes: 30, today: T })
    expect(d.social[T]).toBe(30)
    expect(d.activity[T]).toBe(3) // 2 impulsos + 1 registro (cambiarlo no suma otra vez)
    d = reducer(d, { type: 'SET_SOCIAL', day: '2026-12-20', minutes: 10, today: T })
    expect(d.social['2026-12-20']).toBeUndefined() // no se apuntan días futuros
    const back = normalize(JSON.parse(JSON.stringify(d)))!
    expect(back.social[T]).toBe(30)
    expect(back.urges[T]).toBe(2)
    expect(back.settings.socialGoal).toBe(60)
    expect(badgeStates(back, T).find((b) => b.id === 'impulso-1')?.unlocked).toBe(true)
  })
})
