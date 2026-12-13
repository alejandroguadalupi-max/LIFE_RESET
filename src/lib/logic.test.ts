import { describe, expect, it } from 'vitest'
import { addDays, addMonths, daysInMonth, dow, greeting, weekStart } from './date'
import { createInitialData, normalize, reducer, rollover } from './logic'
import { formatMoney, parseAmount } from './money'
import { bestStreak, computeStreak, dayScore, habitBestStreak, habitDay, habitStreak, insights, isDone, monthSummary } from './stats'
import type { AppData } from './types'

const MON = '2026-12-07'
const SUN = '2026-12-13'

const toggleHabit = (s: AppData, i: number, day: string, today = day) => reducer(s, { type: 'TOGGLE_HABIT', id: s.habits[i].id, day, today })

describe('fechas', () => {
  it('semanas de lunes a domingo y meses', () => {
    expect(weekStart(SUN)).toBe(MON)
    expect(dow(MON)).toBe(0)
    expect(dow(SUN)).toBe(6)
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2027-01', -1)).toBe('2026-12')
    expect(daysInMonth('2028-02')).toHaveLength(29)
  })
  it('saludo según la hora', () => {
    expect(greeting(new Date(2026, 0, 1, 8))).toBe('Buenos días')
    expect(greeting(new Date(2026, 0, 1, 16))).toBe('Buenas tardes')
    expect(greeting(new Date(2026, 0, 1, 23))).toBe('Buenas noches')
  })
})

describe('hábitos', () => {
  it('se reinician al día siguiente conservando historial', () => {
    let s = toggleHabit(createInitialData(MON), 0, MON)
    expect(habitDay(s, MON).done).toBe(1)
    s = reducer(s, { type: 'ROLLOVER', today: addDays(MON, 1) })
    expect(habitDay(s, addDays(MON, 1)).done).toBe(0)
    expect(isDone(s, s.habits[0], MON)).toBe(true)
  })
  it('se pueden corregir los últimos 6 días, no antes ni el futuro', () => {
    const s = createInitialData(addDays(SUN, -20))
    const today = SUN
    expect(toggleHabit(s, 0, addDays(today, -6), today).habitLog[addDays(today, -6)]).toHaveLength(1)
    expect(toggleHabit(s, 0, addDays(today, -7), today).habitLog[addDays(today, -7)]).toBeUndefined()
    expect(toggleHabit(s, 0, addDays(today, 1), today).habitLog[addDays(today, 1)]).toBeUndefined()
  })
  it('los hábitos son diarios: tocan todos los días', () => {
    let s = createInitialData(MON)
    s = reducer(s, { type: 'ADD_HABIT', name: 'Gimnasio', emoji: '💪', days: [0, 2, 4], today: MON })
    const gym = s.habits[s.habits.length - 1]
    expect(habitDay(s, addDays(MON, 1)).due).toBe(6) // también el martes
    for (const d of [MON, addDays(MON, 1), addDays(MON, 2)]) s = reducer(s, { type: 'TOGGLE_HABIT', id: gym.id, day: d, today: d })
    expect(habitStreak(s, gym, addDays(MON, 2))).toBe(3)
    expect(habitBestStreak(s, gym, SUN)).toBe(3)
  })
  it('un día que tocaba y no se hizo rompe la racha; hoy sin hacer no', () => {
    let s = createInitialData(MON)
    const h = s.habits[0]
    for (const d of [MON, addDays(MON, 1), addDays(MON, 3), addDays(MON, 4)]) s = reducer(s, { type: 'TOGGLE_HABIT', id: h.id, day: d, today: d })
    expect(habitStreak(s, h, addDays(MON, 5))).toBe(2)
    expect(habitStreak(s, h, addDays(MON, 6))).toBe(0)
  })
})

describe('tareas y objetivos', () => {
  it('al cambiar de día se borran las hechas y se mantienen las pendientes', () => {
    let s = createInitialData(MON)
    s = reducer(s, { type: 'ADD_TASK', text: 'Pendiente' })
    s = reducer(s, { type: 'ADD_TASK', text: '  Hecha   hoy ', important: true })
    expect(s.tasks[0]).toMatchObject({ text: 'Hecha hoy', important: true })
    s = reducer(s, { type: 'TOGGLE_TASK', id: s.tasks[0].id, today: MON })
    s = rollover(s, addDays(MON, 1))
    expect(s.tasks.map((t) => t.text)).toEqual(['Pendiente'])
  })
  it('máximo 3 objetivos semanales que se reinician el lunes', () => {
    let s = createInitialData(MON)
    for (const t of ['a', 'b', 'c', 'd']) s = reducer(s, { type: 'ADD_GOAL', text: t })
    expect(s.goals).toHaveLength(3)
    expect(rollover(s, SUN).goals).toHaveLength(3)
    expect(rollover(s, addDays(SUN, 1)).goals).toHaveLength(0)
  })
  it('metas de vida con pasos', () => {
    let s = createInitialData(MON)
    s = reducer(s, { type: 'ADD_LIFE_GOAL', title: 'Correr 10 km', area: 'salud', steps: ['Zapatillas', '', 'Correr 3 km'], today: MON })
    const g = s.lifeGoals[0]
    expect(g.steps.map((x) => x.text)).toEqual(['Zapatillas', 'Correr 3 km'])
    s = reducer(s, { type: 'TOGGLE_STEP', goalId: g.id, stepId: g.steps[0].id, today: MON })
    expect(s.lifeGoals[0].steps[0].done).toBe(true)
    expect(s.activity[MON]).toBe(1)
    s = reducer(s, { type: 'TOGGLE_STEP', goalId: g.id, stepId: g.steps[0].id, today: MON })
    expect(s.activity[MON]).toBe(0)
  })
})

describe('bienestar', () => {
  it('el ánimo cuenta como actividad una sola vez al día', () => {
    let s = reducer(createInitialData(MON), { type: 'SET_MOOD', day: MON, mood: 4, today: MON })
    s = reducer(s, { type: 'SET_MOOD', day: MON, mood: 5, today: MON })
    expect(s.journal[MON].mood).toBe(5)
    expect(s.activity[MON]).toBe(1)
  })
  it('el agua suma actividad solo al alcanzar la meta', () => {
    let s = createInitialData(MON)
    s = reducer(s, { type: 'SET_WATER', day: MON, value: 7, today: MON })
    expect(s.activity[MON] ?? 0).toBe(0)
    s = reducer(s, { type: 'SET_WATER', day: MON, value: 8, today: MON })
    expect(s.activity[MON]).toBe(1)
    s = reducer(s, { type: 'SET_WATER', day: MON, value: 6, today: MON })
    expect(s.activity[MON]).toBe(0)
  })
  it('puntuación del día con datos reales', () => {
    let s = createInitialData(MON)
    expect(dayScore(s, MON).score).toBe(0)
    for (let i = 0; i < 5; i++) s = toggleHabit(s, i, MON)
    s = reducer(s, { type: 'SET_WATER', day: MON, value: 8, today: MON })
    s = reducer(s, { type: 'SET_MOOD', day: MON, mood: 3, today: MON })
    expect(dayScore(s, MON).score).toBe(1)
    s = reducer(s, { type: 'ADD_TASK', text: 'X' })
    expect(dayScore(s, MON).score).toBeCloseTo(2 / 3) // hábitos 1 + tareas 0 + diario 1
  })
})

describe('finanzas', () => {
  it('interpreta importes en formato español', () => {
    expect(parseAmount('12,50')).toBe(1250)
    expect(parseAmount('12.5')).toBe(1250)
    expect(parseAmount('1.250,00 €')).toBe(125000)
    expect(parseAmount('0')).toBeNull()
    expect(parseAmount('abc')).toBeNull()
    expect(parseAmount('1,234')).toBeNull()
    expect(formatMoney(125050).replace(/\s/g, ' ')).toBe('1250,50 €')
  })
  it('resumen mensual por categorías', () => {
    let s = createInitialData(MON)
    const add = (type: 'income' | 'expense', amount: number, category: string, date: string) => (s = reducer(s, { type: 'ADD_TX', tx: { type, amount, category, note: '', date }, today: MON }))
    add('income', 150000, 'nomina', MON)
    add('expense', 3000, 'super', MON)
    add('expense', 7000, 'comer', addDays(MON, -1))
    add('expense', 999, 'super', '2026-11-30')
    const m = monthSummary(s, '2026-12')
    expect(m).toMatchObject({ income: 150000, expense: 10000, balance: 140000 })
    expect(m.categories[0]).toEqual({ id: 'comer', amount: 7000 })
  })
  it('huchas: aportar y retirar sin bajar de cero', () => {
    let s = reducer(createInitialData(MON), { type: 'ADD_SAVING', name: 'Viaje', emoji: '✈️', target: 100000 })
    const id = s.savings[0].id
    s = reducer(s, { type: 'DEPOSIT_SAVING', id, amount: 5000, today: MON })
    s = reducer(s, { type: 'DEPOSIT_SAVING', id, amount: -9000, today: MON })
    expect(s.savings[0].saved).toBe(0)
  })
})

describe('rachas', () => {
  it('días consecutivos con actividad; hoy sin actividad no rompe', () => {
    expect(computeStreak({ [addDays(SUN, -2)]: 1, [addDays(SUN, -1)]: 3, [SUN]: 2 }, SUN)).toBe(3)
    expect(computeStreak({ [addDays(SUN, -1)]: 1, [addDays(SUN, -2)]: 1 }, SUN)).toBe(2)
    expect(computeStreak({ [addDays(SUN, -2)]: 4, [SUN]: 1 }, SUN)).toBe(1)
    expect(computeStreak({ [SUN]: 0 }, SUN)).toBe(0)
  })
  it('mejor racha histórica', () => {
    expect(bestStreak({ '2026-12-01': 1, '2026-12-02': 2, '2026-12-03': 1, '2026-12-05': 1, '2026-12-06': 0 })).toBe(3)
  })
})

describe('descubrimientos', () => {
  it('sin datos no inventa nada', () => {
    expect(insights(createInitialData(MON), MON)).toEqual([])
  })
  it('aparecen con datos suficientes', () => {
    let s = createInitialData(addDays(SUN, -30))
    for (let i = 4; i >= 0; i--) s = toggleHabit(s, 0, addDays(SUN, -i), SUN)
    s = reducer(s, { type: 'ADD_WISH', name: 'Bolso', emoji: '👜', price: 4000, waitDays: 7, today: SUN })
    s = reducer(s, { type: 'DECIDE_WISH', id: s.wishes[0].id, status: 'skipped', today: SUN })
    const texts = insights(s, SUN).map((x) => x.text)
    expect(texts.some((t) => t.includes('Beber agua') && t.includes('5'))).toBe(true)
    expect(texts.some((t) => t.includes('caprichos') && t.includes('40'))).toBe(true)
  })
})

describe('datos guardados', () => {
  it('migra datos de la versión 1 sin perder nada', () => {
    const v1 = {
      version: 1,
      userName: 'Sam',
      onboarded: true,
      lastDay: SUN,
      habits: [{ id: 'h1', name: 'Beber agua' }, { id: 'h2', name: 'Meditar' }],
      habitLog: { [MON]: ['h1'], [SUN]: ['h1', 'h2'] },
      tasks: [{ id: 't1', text: 'Algo', done: false }],
      goals: [{ id: 'g1', text: 'Leer', done: true, completedOn: SUN }],
      goalsWeek: MON,
      activity: { [MON]: 1, [SUN]: 3 },
    }
    const d = normalize(v1)!
    expect(d.version).toBe(2)
    expect(d.settings.userName).toBe('Sam')
    expect(d.habits[0]).toMatchObject({ emoji: '💧', days: [0, 1, 2, 3, 4, 5, 6], createdOn: MON })
    expect(d.habits[1].emoji).toBe('✨')
    expect(d.tasks[0].important).toBe(false)
    expect(d.goals[0].done).toBe(true)
    expect(habitStreak(d, d.habits[0], SUN)).toBe(1)
    expect(d.activity[SUN]).toBe(3)
    expect(d.transactions).toEqual([])
  })
  it('rechaza datos inválidos y acepta los propios', () => {
    expect(normalize(null)).toBeNull()
    expect(normalize({ foo: 1 })).toBeNull()
    const d = createInitialData(MON)
    expect(normalize(JSON.parse(JSON.stringify(d)))).toEqual(d)
  })
})
