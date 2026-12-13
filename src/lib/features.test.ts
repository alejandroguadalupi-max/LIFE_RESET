import { describe, expect, it } from 'vitest'
import { addDays } from './date'
import { createInitialData, MAX_PHOTOS, normalize, reducer, rollover } from './logic'
import { nextOccurrence, upcomingEvents } from './review'
import { computeStreak, dayScore } from './stats'
import { daySummary, daysWithContent, memories, searchJournal, writingStreak } from './daylog'
import { buildFeed, STORIES, storyOfTheDay, TRUTHS } from './stories'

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
    d = reducer(d, { type: 'SET_JOURNAL', day: T, note: 'Buen día', today: T })
    expect(dayScore(d, T).parts.find((p) => p.key === 'diary')?.done).toBe(1)
    expect(d.activity[T]).toBe(1)
    d = reducer(d, { type: 'SET_JOURNAL', day: T, note: 'Buen día, de verdad', today: T })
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
    const Y = '2025-12-14'
    let d = createInitialData(Y)
    d = reducer(d, { type: 'ADD_PHOTO', day: Y, photo: 'p1', today: Y })
    d = reducer(d, { type: 'ADD_PHOTO', day: Y, photo: 'p2', today: Y })
    expect(d.journal[Y].photos).toEqual(['p1', 'p2'])
    expect(d.activity[Y]).toBe(1)
    expect(memories(d, T).map((m) => m.label)).toEqual(['Hace un año'])
    d = reducer(d, { type: 'SET_COVER', day: Y, photo: 'p2', today: Y })
    expect(d.journal[Y].photos).toEqual(['p2', 'p1'])
    for (let i = 3; i <= 9; i++) d = reducer(d, { type: 'ADD_PHOTO', day: Y, photo: `p${i}`, today: Y })
    expect(d.journal[Y].photos).toHaveLength(MAX_PHOTOS)
    for (const p of [...d.journal[Y].photos]) d = reducer(d, { type: 'REMOVE_PHOTO', day: Y, photo: p, today: Y })
    expect(d.journal[Y].photos).toEqual([])
    expect(d.activity[Y]).toBe(0)
  })
  it('cuando el día pasa, su diario queda guardado y no se puede cambiar', () => {
    const Y = addDays(T, -1)
    let d = createInitialData(Y)
    d = reducer(d, { type: 'SET_JOURNAL', day: Y, note: 'Ayer', today: Y })
    d = reducer(d, { type: 'ADD_PHOTO', day: Y, photo: 'p1', today: Y })
    d = reducer(d, { type: 'SET_MOOD', day: Y, mood: 4, today: Y })
    const before = d.journal[Y]
    d = reducer(d, { type: 'SET_JOURNAL', day: Y, note: 'Cambiado', today: T })
    d = reducer(d, { type: 'ADD_PHOTO', day: Y, photo: 'p2', today: T })
    d = reducer(d, { type: 'REMOVE_PHOTO', day: Y, photo: 'p1', today: T })
    d = reducer(d, { type: 'SET_MOOD', day: Y, mood: 1, today: T })
    expect(d.journal[Y]).toBe(before)
    d = reducer(d, { type: 'ADD_PHOTO', day: '2099-01-01', photo: 'x', today: T })
    expect(d.journal['2099-01-01']).toBeUndefined()
  })
  it('las fotos antiguas (una por día) se migran', () => {
    const d = createInitialData(T)
    const old = normalize({ ...d, journal: { [T]: { gratitude: [], note: 'hola', photo: 'viejo' } } })!
    expect(old.journal[T].photos).toEqual(['viejo'])
  })
  it('titular, racha y búsqueda del diario', () => {
    const d2 = addDays(T, -2)
    const d1 = addDays(T, -1)
    let d = createInitialData(d2)
    d = reducer(d, { type: 'SET_JOURNAL', day: d2, note: 'Paseo por el río', today: d2 })
    d = reducer(d, { type: 'SET_JOURNAL', day: d1, title: 'Cumpleaños de Lucía', today: d1 })
    expect(writingStreak(d, T)).toBe(2)
    d = reducer(d, { type: 'SET_JOURNAL', day: T, note: 'Hoy escribo', today: T })
    expect(writingStreak(d, T)).toBe(3)
    expect(searchJournal(d, 'rio', T)).toEqual([d2])
    expect(searchJournal(d, 'LUCÍA', T)).toEqual([d1])
    expect(d.activity[d1]).toBe(1)
  })
  it('racha de días entrando en la app', () => {
    let d = createInitialData(addDays(T, -2))
    d = reducer(d, { type: 'VISIT', today: addDays(T, -1) })
    d = reducer(d, { type: 'VISIT', today: T })
    expect(computeStreak(d.visits, T)).toBe(3)
    expect(reducer(d, { type: 'VISIT', today: T })).toBe(d)
    // datos de antes: los días con actividad cuentan como visitas
    const { visits: _v, ...old } = { ...d, activity: { [T]: 2, [addDays(T, -5)]: 1, [addDays(T, -6)]: 0 } }
    void _v
    expect(Object.keys(normalize(old)!.visits).sort()).toEqual([addDays(T, -5), T])
  })
  it('metas: apuntar lo que haces para acercarte', () => {
    let d = createInitialData(T)
    d = reducer(d, { type: 'ADD_LIFE_GOAL', title: 'Correr un 10K', area: 'salud', steps: [], why: 'Sentirme fuerte', today: T })
    const g = d.lifeGoals[0]
    expect(g.why).toBe('Sentirme fuerte')
    d = reducer(d, { type: 'ADD_GOAL_NOTE', goalId: g.id, text: 'Salí a correr 3 km', today: T })
    d = reducer(d, { type: 'ADD_GOAL_NOTE', goalId: g.id, text: 'Y estiré', today: T })
    expect(d.lifeGoals[0].notes.map((n) => n.text)).toEqual(['Y estiré', 'Salí a correr 3 km'])
    expect(d.activity[T]).toBe(1)
    d = reducer(d, { type: 'DELETE_GOAL_NOTE', goalId: g.id, noteId: d.lifeGoals[0].notes[0].id })
    expect(d.lifeGoals[0].notes).toHaveLength(1)
    // metas antiguas: los pasos hechos pasan a ser avances
    const old = normalize({ ...d, lifeGoals: [{ id: 'x', title: 'Viejo', area: 'mente', steps: [{ id: 's', text: 'Paso', done: true, completedOn: T }], done: false, createdOn: T }] })!
    expect(old.lifeGoals[0].notes).toEqual([{ id: 's', day: T, text: '✓ Paso' }])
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
    for (const x of STORIES) expect(x.story.length && x.lesson && x.source).toBeTruthy()
    for (const t of TRUTHS) expect(t.title && t.text && t.source).toBeTruthy()
    const feed = buildFeed(T, 40)
    expect(feed[0]).toMatchObject({ kind: 'story', story: storyOfTheDay(T) })
    expect(feed.some((c) => c.kind === 'truth')).toBe(true)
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
  })
})
