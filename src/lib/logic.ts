import { addDays, weekStart } from './date'
import { uid } from './id'
import type { Accent, AppData, AreaId, DateKey, DiaryLock, Habit, JournalEntry, LifeEvent, LifeGoal, Mood, SavingsGoal, Settings, Task, Theme, Transaction, Wish } from './types'

export const MAX_GOALS = 3
export const MAX_INTENTIONS = 3
export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]
/** Límite de días hacia atrás que se recorren al calcular rachas (el historial se guarda entero). */
export const HABIT_HISTORY_DAYS = 3660

export const THEMES: Theme[] = ['system', 'light', 'dark']
export const ACCENTS: Accent[] = ['lavanda', 'oceano', 'rosa', 'esmeralda', 'ambar', 'grafito']

export const DEFAULT_SETTINGS: Settings = { why: '', theme: 'system', accent: 'lavanda', sleepGoal: 8, userName: '', waterGoal: 8, focusMinutes: 25, monthlyBudget: 0, socialGoal: 60, diaryLock: null }

const EXAMPLE_HABITS: [string, string][] = [
  ['💧', 'Beber agua'],
  ['📖', 'Leer 10 minutos'],
  ['🏃', 'Hacer ejercicio'],
  ['😴', 'Dormir 8 horas'],
  ['📵', 'No usar el móvil al despertar'],
]

export function createInitialData(today: DateKey): AppData {
  return {
    version: 2,
    onboarded: false,
    lastDay: today,
    settings: { ...DEFAULT_SETTINGS },
    habits: EXAMPLE_HABITS.map(([emoji, name]) => ({ id: uid(), name, emoji, days: [...ALL_DAYS], createdOn: today })),
    habitLog: {},
    tasks: [],
    goals: [],
    goalsWeek: weekStart(today),
    lifeGoals: [],
    journal: {},
    water: {},
    focus: {},
    transactions: [],
    savings: [],
    activity: {},
    intentions: {},
    events: [],
    sleep: {},
    mindful: {},
    badges: [],
    taskLog: {},
    goalLog: {},
    noSpend: [],
    wishes: [],
    social: {},
    urges: {},
    stories: {},
    missions: {},
    visits: { [today]: 1 },
  }
}

/**
 * Cambio de día: los hábitos se "reinician" solos porque se leen de habitLog[día];
 * aquí limpiamos tareas completadas en días anteriores (las pendientes se mantienen),
 * reiniciamos los objetivos semanales si empezó una semana nueva y recortamos historial muy antiguo.
 */
export function rollover(data: AppData, today: DateKey): AppData {
  if (data.lastDay === today) return data
  const week = weekStart(today)
  // Antes de limpiar, lo completado pasa al historial para poder verlo en el diario.
  const taskLog = { ...data.taskLog }
  for (const t of data.tasks) {
    if (t.done && t.completedOn && t.completedOn !== today) taskLog[t.completedOn] = [...(taskLog[t.completedOn] ?? []), t.text]
  }
  const goalLog = { ...data.goalLog }
  const doneGoals = data.goals.filter((g) => g.done).map((g) => g.text)
  if (data.goalsWeek !== week && doneGoals.length) goalLog[data.goalsWeek] = [...(goalLog[data.goalsWeek] ?? []), ...doneGoals]
  return {
    ...data,
    lastDay: today,
    visits: data.visits[today] ? data.visits : { ...data.visits, [today]: 1 },
    tasks: data.tasks.filter((t) => !t.done || t.completedOn === today),
    goals: data.goalsWeek === week ? data.goals : [],
    goalsWeek: week,
    taskLog,
    goalLog,
  }
}

const emptyEntry = (): JournalEntry => ({ gratitude: ['', '', ''], note: '', photos: [] })
/** Fotos por día como máximo. */
export const MAX_PHOTOS = 6

function bump(activity: Record<DateKey, number>, day: DateKey | undefined, delta: number) {
  if (!day || delta === 0) return activity
  return { ...activity, [day]: Math.max(0, (activity[day] ?? 0) + delta) }
}

const clean = (s: string, max: number) => s.trim().replace(/\s+/g, ' ').slice(0, max)
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(n)))
const mapById = <T extends { id: string }>(arr: T[], id: string, fn: (x: T) => T) => arr.map((x) => (x.id === id ? fn(x) : x))

export type Action =
  | { type: 'ROLLOVER'; today: DateKey }
  | { type: 'VISIT'; today: DateKey }
  // Propósitos, eventos, bienestar, logros
  | { type: 'ADD_INTENTION'; text: string; today: DateKey }
  | { type: 'TOGGLE_INTENTION'; id: string; today: DateKey }
  | { type: 'DELETE_INTENTION'; id: string; today: DateKey }
  | { type: 'ADD_EVENT'; event: Omit<LifeEvent, 'id'> & { id?: string } }
  | { type: 'UPDATE_EVENT'; id: string; patch: Partial<Omit<LifeEvent, 'id'>> }
  | { type: 'DELETE_EVENT'; id: string }
  | { type: 'SET_SLEEP'; day: DateKey; hours: number | null; today: DateKey }
  | { type: 'ADD_MINDFUL'; minutes: number; today: DateKey }
  | { type: 'MARK_BADGES'; ids: string[] }
  | { type: 'ADD_PHOTO'; day: DateKey; photo: string; today: DateKey }
  | { type: 'REMOVE_PHOTO'; day: DateKey; photo: string; today: DateKey }
  | { type: 'SET_COVER'; day: DateKey; photo: string; today: DateKey }
  | { type: 'TOGGLE_NO_SPEND'; day: DateKey; today: DateKey }
  | { type: 'SET_SOCIAL'; day: DateKey; minutes: number | null; today: DateKey }
  | { type: 'ADD_URGE'; today: DateKey }
  | { type: 'READ_STORY'; id: string; today: DateKey }
  | { type: 'ADD_WISH'; name: string; emoji: string; price: number; waitDays: number; today: DateKey }
  | { type: 'DECIDE_WISH'; id: string; status: Wish['status']; today: DateKey }
  | { type: 'DELETE_WISH'; id: string }
  | { type: 'FINISH_ONBOARDING'; name: string }
  | { type: 'UPDATE_SETTINGS'; patch: Partial<Settings> }
  // Hábitos
  | { type: 'ADD_HABIT'; name: string; emoji: string; days: number[]; today: DateKey }
  | { type: 'UPDATE_HABIT'; id: string; patch: Partial<Pick<Habit, 'name' | 'emoji' | 'days'>> }
  | { type: 'DELETE_HABIT'; id: string }
  | { type: 'TOGGLE_HABIT'; id: string; day: DateKey; today: DateKey }
  // Tareas
  | { type: 'ADD_TASK'; text: string; important?: boolean }
  | { type: 'EDIT_TASK'; id: string; text: string }
  | { type: 'TOGGLE_IMPORTANT'; id: string }
  | { type: 'DELETE_TASK'; id: string }
  | { type: 'RESTORE_TASK'; task: Task; index: number }
  | { type: 'TOGGLE_TASK'; id: string; today: DateKey }
  // Objetivos semanales
  | { type: 'ADD_GOAL'; text: string }
  | { type: 'EDIT_GOAL'; id: string; text: string }
  | { type: 'DELETE_GOAL'; id: string }
  | { type: 'TOGGLE_GOAL'; id: string; today: DateKey }
  // Metas de vida
  | { type: 'ADD_LIFE_GOAL'; title: string; area: AreaId; deadline?: DateKey; steps: string[]; why?: string; today: DateKey }
  | { type: 'UPDATE_LIFE_GOAL'; id: string; patch: Partial<Pick<LifeGoal, 'title' | 'area' | 'deadline' | 'why'>> }
  | { type: 'ADD_GOAL_NOTE'; goalId: string; text: string; today: DateKey }
  | { type: 'DELETE_GOAL_NOTE'; goalId: string; noteId: string }
  | { type: 'DELETE_LIFE_GOAL'; id: string }
  | { type: 'TOGGLE_LIFE_GOAL'; id: string; today: DateKey }
  | { type: 'ADD_STEP'; goalId: string; text: string }
  | { type: 'TOGGLE_STEP'; goalId: string; stepId: string; today: DateKey }
  | { type: 'DELETE_STEP'; goalId: string; stepId: string }
  // Bienestar
  | { type: 'SET_MOOD'; day: DateKey; mood: Mood; today: DateKey }
  | { type: 'SET_JOURNAL'; day: DateKey; gratitude?: string[]; note?: string; title?: string; today: DateKey }
  | { type: 'SET_WATER'; day: DateKey; value: number; today: DateKey }
  | { type: 'ADD_FOCUS'; minutes: number; today: DateKey }
  // Finanzas
  | { type: 'ADD_TX'; tx: Omit<Transaction, 'id'>; today: DateKey }
  | { type: 'UPDATE_TX'; id: string; patch: Partial<Omit<Transaction, 'id'>> }
  | { type: 'DELETE_TX'; id: string }
  | { type: 'RESTORE_TX'; tx: Transaction; index: number }
  | { type: 'ADD_SAVING'; name: string; emoji: string; target: number }
  | { type: 'UPDATE_SAVING'; id: string; patch: Partial<Pick<SavingsGoal, 'name' | 'emoji' | 'target'>> }
  | { type: 'DELETE_SAVING'; id: string }
  | { type: 'DEPOSIT_SAVING'; id: string; amount: number; today: DateKey }
  | { type: 'REPLACE'; data: AppData; today: DateKey }
  | { type: 'TOGGLE_MISSION'; id: string; today: DateKey }
  | { type: 'SET_DIARY_LOCK'; lock: DiaryLock | null }

export function reducer(state: AppData, action: Action): AppData {
  // Si el día cambió justo antes de una acción, primero aplicamos el cambio de día.
  if ('today' in action && state.lastDay !== action.today) state = rollover(state, action.today)

  switch (action.type) {
    case 'ROLLOVER':
      return state
    case 'VISIT':
      return state.visits[action.today] ? state : { ...state, visits: { ...state.visits, [action.today]: 1 } }

    /* ----- Propósitos del día ----- */
    case 'ADD_INTENTION': {
      const list = state.intentions[action.today] ?? []
      const text = clean(action.text, 100)
      if (!text || list.length >= MAX_INTENTIONS) return state
      return { ...state, intentions: { ...state.intentions, [action.today]: [...list, { id: uid(), text, done: false }] } }
    }
    case 'TOGGLE_INTENTION': {
      const list = state.intentions[action.today] ?? []
      const it = list.find((x) => x.id === action.id)
      if (!it) return state
      return {
        ...state,
        intentions: { ...state.intentions, [action.today]: mapById(list, action.id, (x) => ({ ...x, done: !x.done })) },
        activity: bump(state.activity, action.today, it.done ? -1 : 1),
      }
    }
    case 'DELETE_INTENTION': {
      const list = state.intentions[action.today] ?? []
      const it = list.find((x) => x.id === action.id)
      if (!it) return state
      return {
        ...state,
        intentions: { ...state.intentions, [action.today]: list.filter((x) => x.id !== action.id) },
        activity: it.done ? bump(state.activity, action.today, -1) : state.activity,
      }
    }

    /* ----- Fechas importantes ----- */
    case 'ADD_EVENT': {
      const title = clean(action.event.title, 60)
      if (!title || !action.event.date) return state
      return { ...state, events: [...state.events, { ...action.event, title, id: action.event.id || uid() }] }
    }
    case 'UPDATE_EVENT': {
      const p = { ...action.patch }
      if (p.title !== undefined) p.title = clean(p.title, 60)
      if (p.title === '') delete p.title
      return { ...state, events: mapById(state.events, action.id, (e) => ({ ...e, ...p })) }
    }
    case 'DELETE_EVENT':
      return { ...state, events: state.events.filter((e) => e.id !== action.id) }

    /* ----- Bienestar ----- */
    case 'SET_SLEEP': {
      const had = state.sleep[action.day] !== undefined
      const sleep = { ...state.sleep }
      if (action.hours === null) delete sleep[action.day]
      else sleep[action.day] = Math.min(16, Math.max(0, Math.round(action.hours * 2) / 2))
      const has = sleep[action.day] !== undefined
      return { ...state, sleep, activity: bump(state.activity, action.day, (has ? 1 : 0) - (had ? 1 : 0)) }
    }
    case 'ADD_MINDFUL': {
      const minutes = Math.max(0, Math.round(action.minutes))
      if (!minutes) return state
      return {
        ...state,
        mindful: { ...state.mindful, [action.today]: (state.mindful[action.today] ?? 0) + minutes },
        activity: bump(state.activity, action.today, 1),
      }
    }
    // El diario solo se escribe el mismo día: cuando el día pasa, queda guardado para siempre.
    case 'ADD_PHOTO': {
      if (action.day !== action.today) return state
      const entry = state.journal[action.day] ?? emptyEntry()
      if (entry.photos.includes(action.photo) || entry.photos.length >= MAX_PHOTOS) return state
      const next = { ...entry, photos: [...entry.photos, action.photo] }
      const first = entry.photos.length === 0
      return { ...state, journal: { ...state.journal, [action.day]: next }, activity: first ? bump(state.activity, action.day, 1) : state.activity }
    }
    case 'REMOVE_PHOTO': {
      if (action.day !== action.today) return state
      const entry = state.journal[action.day]
      if (!entry?.photos.includes(action.photo)) return state
      const photos = entry.photos.filter((p) => p !== action.photo)
      return { ...state, journal: { ...state.journal, [action.day]: { ...entry, photos } }, activity: photos.length ? state.activity : bump(state.activity, action.day, -1) }
    }
    case 'SET_COVER': {
      if (action.day !== action.today) return state
      const entry = state.journal[action.day]
      if (!entry?.photos.includes(action.photo)) return state
      return { ...state, journal: { ...state.journal, [action.day]: { ...entry, photos: [action.photo, ...entry.photos.filter((p) => p !== action.photo)] } } }
    }
    case 'TOGGLE_NO_SPEND': {
      if (action.day > action.today) return state
      const has = state.noSpend.includes(action.day)
      return {
        ...state,
        noSpend: has ? state.noSpend.filter((d) => d !== action.day) : [...state.noSpend, action.day].sort(),
        activity: bump(state.activity, action.day, has ? -1 : 1),
      }
    }
    case 'SET_SOCIAL': {
      if (action.day > action.today) return state
      const social = { ...state.social }
      const had = social[action.day] !== undefined
      if (action.minutes === null) delete social[action.day]
      else social[action.day] = clamp(Math.round(action.minutes), 0, 24 * 60)
      const has = social[action.day] !== undefined
      return { ...state, social, activity: bump(state.activity, action.day, (has ? 1 : 0) - (had ? 1 : 0)) }
    }
    case 'ADD_URGE':
      return {
        ...state,
        urges: { ...state.urges, [action.today]: (state.urges[action.today] ?? 0) + 1 },
        activity: bump(state.activity, action.today, 1),
      }
    case 'TOGGLE_MISSION': {
      const missions = { ...state.missions }
      const had = !!missions[action.today]
      if (had) delete missions[action.today]
      else missions[action.today] = action.id
      return { ...state, missions, activity: bump(state.activity, action.today, had ? -1 : 1) }
    }
    case 'SET_DIARY_LOCK':
      return { ...state, settings: { ...state.settings, diaryLock: action.lock } }
    case 'READ_STORY': {
      if (state.stories[action.today]) return state
      return { ...state, stories: { ...state.stories, [action.today]: action.id }, activity: bump(state.activity, action.today, 1) }
    }
    case 'ADD_WISH': {
      const name = clean(action.name, 60)
      if (!name) return state
      const wish: Wish = { id: uid(), name, emoji: action.emoji || '🛍️', price: Math.max(0, Math.round(action.price)), createdOn: action.today, waitDays: clamp(action.waitDays, 1, 90), status: 'waiting' }
      return { ...state, wishes: [wish, ...state.wishes] }
    }
    case 'DECIDE_WISH': {
      const w = state.wishes.find((x) => x.id === action.id)
      if (!w) return state
      const status = action.status
      const resisted = status === 'skipped' && w.status !== 'skipped'
      return {
        ...state,
        wishes: mapById(state.wishes, action.id, (x) => ({ ...x, status, decidedOn: status === 'waiting' ? undefined : action.today })),
        activity: resisted ? bump(state.activity, action.today, 1) : state.activity,
      }
    }
    case 'DELETE_WISH':
      return { ...state, wishes: state.wishes.filter((w) => w.id !== action.id) }

    case 'MARK_BADGES': {
      const fresh = action.ids.filter((id) => !state.badges.includes(id))
      return fresh.length ? { ...state, badges: [...state.badges, ...fresh] } : state
    }
    case 'FINISH_ONBOARDING':
      return { ...state, onboarded: true, settings: { ...state.settings, userName: clean(action.name, 30) } }
    case 'UPDATE_SETTINGS': {
      const p = action.patch
      const s = { ...state.settings }
      if (p.userName !== undefined) s.userName = clean(p.userName, 30)
      if (p.why !== undefined) s.why = p.why.trim().slice(0, 140)
      if (p.waterGoal !== undefined) s.waterGoal = clamp(p.waterGoal, 1, 20)
      if (p.focusMinutes !== undefined) s.focusMinutes = clamp(p.focusMinutes, 5, 120)
      if (p.socialGoal !== undefined) s.socialGoal = clamp(p.socialGoal, 0, 600)
      if (p.monthlyBudget !== undefined) s.monthlyBudget = Math.max(0, Math.round(p.monthlyBudget))
      if (p.theme !== undefined && THEMES.includes(p.theme)) s.theme = p.theme
      if (p.accent !== undefined && ACCENTS.includes(p.accent)) s.accent = p.accent
      if (p.sleepGoal !== undefined) s.sleepGoal = Math.min(12, Math.max(4, Math.round(p.sleepGoal * 2) / 2))
      return { ...state, settings: s }
    }

    /* ----- Hábitos ----- */
    case 'ADD_HABIT': {
      const name = clean(action.name, 60)
      if (!name) return state
      // Hábitos diarios: siempre todos los días.
      return { ...state, habits: [...state.habits, { id: uid(), name, emoji: action.emoji || '✨', days: [...ALL_DAYS], createdOn: action.today }] }
    }
    case 'UPDATE_HABIT': {
      const p = action.patch
      const name = p.name !== undefined ? clean(p.name, 60) : undefined
      if (name === '') return state
      if (p.days && !p.days.length) return state
      return {
        ...state,
        habits: mapById(state.habits, action.id, (h) => ({
          ...h,
          ...(name ? { name } : {}),
          ...(p.emoji ? { emoji: p.emoji } : {}),
          ...(p.days ? { days: [...new Set(p.days)].sort() } : {}),
        })),
      }
    }
    case 'DELETE_HABIT':
      return { ...state, habits: state.habits.filter((h) => h.id !== action.id) }
    case 'TOGGLE_HABIT': {
      const { day, today } = action
      // Solo hoy y los 6 días anteriores (para corregir un olvido), nunca el futuro.
      if (day > today || day < addDays(today, -6)) return state
      const done = state.habitLog[day] ?? []
      const isDone = done.includes(action.id)
      return {
        ...state,
        habitLog: { ...state.habitLog, [day]: isDone ? done.filter((id) => id !== action.id) : [...done, action.id] },
        activity: bump(state.activity, day, isDone ? -1 : 1),
      }
    }

    /* ----- Tareas ----- */
    case 'ADD_TASK': {
      const text = clean(action.text, 120)
      if (!text) return state
      return { ...state, tasks: [{ id: uid(), text, done: false, important: !!action.important }, ...state.tasks] }
    }
    case 'EDIT_TASK': {
      const text = clean(action.text, 120)
      if (!text) return state
      return { ...state, tasks: mapById(state.tasks, action.id, (t) => ({ ...t, text })) }
    }
    case 'TOGGLE_IMPORTANT':
      return { ...state, tasks: mapById(state.tasks, action.id, (t) => ({ ...t, important: !t.important })) }
    case 'DELETE_TASK':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) }
    case 'RESTORE_TASK': {
      const tasks = [...state.tasks]
      tasks.splice(Math.min(action.index, tasks.length), 0, action.task)
      return { ...state, tasks }
    }
    case 'TOGGLE_TASK': {
      const task = state.tasks.find((t) => t.id === action.id)
      if (!task) return state
      return {
        ...state,
        tasks: mapById(state.tasks, task.id, (t) => (t.done ? { ...t, done: false, completedOn: undefined } : { ...t, done: true, completedOn: action.today })),
        activity: task.done ? bump(state.activity, task.completedOn, -1) : bump(state.activity, action.today, 1),
      }
    }

    /* ----- Objetivos semanales ----- */
    case 'ADD_GOAL': {
      const text = clean(action.text, 80)
      if (!text || state.goals.length >= MAX_GOALS) return state
      return { ...state, goals: [...state.goals, { id: uid(), text, done: false }] }
    }
    case 'EDIT_GOAL': {
      const text = clean(action.text, 80)
      if (!text) return state
      return { ...state, goals: mapById(state.goals, action.id, (g) => ({ ...g, text })) }
    }
    case 'DELETE_GOAL':
      return { ...state, goals: state.goals.filter((g) => g.id !== action.id) }
    case 'TOGGLE_GOAL': {
      const goal = state.goals.find((g) => g.id === action.id)
      if (!goal) return state
      return {
        ...state,
        goals: mapById(state.goals, goal.id, (g) => (g.done ? { ...g, done: false, completedOn: undefined } : { ...g, done: true, completedOn: action.today })),
        activity: goal.done ? bump(state.activity, goal.completedOn, -1) : bump(state.activity, action.today, 1),
      }
    }

    /* ----- Metas de vida ----- */
    case 'ADD_LIFE_GOAL': {
      const title = clean(action.title, 80)
      if (!title) return state
      const steps = action.steps.map((s) => clean(s, 80)).filter(Boolean).map((text) => ({ id: uid(), text, done: false }))
      const why = action.why ? action.why.trim().slice(0, 200) : ''
      const goal: LifeGoal = { id: uid(), title, why: why || undefined, area: action.area, deadline: action.deadline || undefined, steps, notes: [], done: false, createdOn: action.today }
      return { ...state, lifeGoals: [goal, ...state.lifeGoals] }
    }
    case 'UPDATE_LIFE_GOAL': {
      const p = action.patch
      const title = p.title !== undefined ? clean(p.title, 80) : undefined
      if (title === '') return state
      return {
        ...state,
        lifeGoals: mapById(state.lifeGoals, action.id, (g) => ({
          ...g,
          ...(title ? { title } : {}),
          ...(p.area ? { area: p.area } : {}),
          ...('deadline' in p ? { deadline: p.deadline || undefined } : {}),
          ...('why' in p ? { why: p.why?.trim().slice(0, 200) || undefined } : {}),
        })),
      }
    }
    case 'ADD_GOAL_NOTE': {
      const text = action.text.trim().slice(0, 1000)
      const goal = state.lifeGoals.find((g) => g.id === action.goalId)
      if (!text || !goal) return state
      const first = !goal.notes.some((n) => n.day === action.today)
      return {
        ...state,
        lifeGoals: mapById(state.lifeGoals, goal.id, (g) => ({ ...g, notes: [{ id: uid(), day: action.today, text }, ...g.notes] })),
        activity: first ? bump(state.activity, action.today, 1) : state.activity,
      }
    }
    case 'DELETE_GOAL_NOTE': {
      const goal = state.lifeGoals.find((g) => g.id === action.goalId)
      const note = goal?.notes.find((n) => n.id === action.noteId)
      if (!goal || !note) return state
      const notes = goal.notes.filter((n) => n.id !== note.id)
      const last = !notes.some((n) => n.day === note.day)
      return { ...state, lifeGoals: mapById(state.lifeGoals, goal.id, (g) => ({ ...g, notes })), activity: last ? bump(state.activity, note.day, -1) : state.activity }
    }
    case 'DELETE_LIFE_GOAL':
      return { ...state, lifeGoals: state.lifeGoals.filter((g) => g.id !== action.id) }
    case 'TOGGLE_LIFE_GOAL': {
      const goal = state.lifeGoals.find((g) => g.id === action.id)
      if (!goal) return state
      return {
        ...state,
        lifeGoals: mapById(state.lifeGoals, goal.id, (g) => (g.done ? { ...g, done: false, completedOn: undefined } : { ...g, done: true, completedOn: action.today })),
        activity: goal.done ? bump(state.activity, goal.completedOn, -1) : bump(state.activity, action.today, 1),
      }
    }
    case 'ADD_STEP': {
      const text = clean(action.text, 80)
      if (!text) return state
      return { ...state, lifeGoals: mapById(state.lifeGoals, action.goalId, (g) => ({ ...g, steps: [...g.steps, { id: uid(), text, done: false }] })) }
    }
    case 'TOGGLE_STEP': {
      const step = state.lifeGoals.find((g) => g.id === action.goalId)?.steps.find((s) => s.id === action.stepId)
      if (!step) return state
      return {
        ...state,
        lifeGoals: mapById(state.lifeGoals, action.goalId, (g) => ({
          ...g,
          steps: mapById(g.steps, step.id, (s) => (s.done ? { ...s, done: false, completedOn: undefined } : { ...s, done: true, completedOn: action.today })),
        })),
        activity: step.done ? bump(state.activity, step.completedOn, -1) : bump(state.activity, action.today, 1),
      }
    }
    case 'DELETE_STEP':
      return { ...state, lifeGoals: mapById(state.lifeGoals, action.goalId, (g) => ({ ...g, steps: g.steps.filter((s) => s.id !== action.stepId) })) }

    /* ----- Bienestar ----- */
    case 'SET_MOOD': {
      if (action.day !== action.today) return state
      const entry = state.journal[action.day] ?? emptyEntry()
      return {
        ...state,
        journal: { ...state.journal, [action.day]: { ...entry, mood: action.mood } },
        activity: entry.mood ? state.activity : bump(state.activity, action.day, 1),
      }
    }
    case 'SET_JOURNAL': {
      if (action.day !== action.today) return state
      const entry = state.journal[action.day] ?? emptyEntry()
      const next = {
        ...entry,
        ...(action.gratitude ? { gratitude: action.gratitude.slice(0, 3).map((g) => g.slice(0, 120)) } : {}),
        ...(action.note !== undefined ? { note: action.note.slice(0, 5000) } : {}),
        ...(action.title !== undefined ? { title: action.title.slice(0, 80) } : {}),
      }
      // Escribir en el diario cuenta como acción del día (una vez).
      const wrote = (e: JournalEntry) => e.note.trim() !== '' || !!e.title?.trim() || e.gratitude.some((g) => g.trim() !== '')
      const delta = (wrote(next) ? 1 : 0) - (wrote(entry) ? 1 : 0)
      return { ...state, journal: { ...state.journal, [action.day]: next }, activity: bump(state.activity, action.day, delta) }
    }
    case 'SET_WATER': {
      const goal = state.settings.waterGoal
      const before = state.water[action.day] ?? 0
      const after = clamp(action.value, 0, 30)
      const delta = Number(after >= goal) - Number(before >= goal)
      return { ...state, water: { ...state.water, [action.day]: after }, activity: bump(state.activity, action.day, delta) }
    }
    case 'ADD_FOCUS': {
      const minutes = clamp(action.minutes, 0, 600)
      if (!minutes) return state
      return {
        ...state,
        focus: { ...state.focus, [action.today]: (state.focus[action.today] ?? 0) + minutes },
        activity: bump(state.activity, action.today, 1),
      }
    }

    /* ----- Finanzas ----- */
    case 'ADD_TX': {
      const { tx } = action
      if (!(tx.amount > 0)) return state
      const newTx: Transaction = { ...tx, id: uid(), note: clean(tx.note, 80), amount: Math.round(tx.amount) }
      return { ...state, transactions: [newTx, ...state.transactions], activity: bump(state.activity, action.today, 1) }
    }
    case 'UPDATE_TX': {
      const p = action.patch
      if (p.amount !== undefined && !(p.amount > 0)) return state
      return {
        ...state,
        transactions: mapById(state.transactions, action.id, (t) => ({ ...t, ...p, ...(p.note !== undefined ? { note: clean(p.note, 80) } : {}) })),
      }
    }
    case 'DELETE_TX':
      return { ...state, transactions: state.transactions.filter((t) => t.id !== action.id) }
    case 'RESTORE_TX': {
      const transactions = [...state.transactions]
      transactions.splice(Math.min(action.index, transactions.length), 0, action.tx)
      return { ...state, transactions }
    }
    case 'ADD_SAVING': {
      const name = clean(action.name, 40)
      if (!name || !(action.target > 0)) return state
      return { ...state, savings: [...state.savings, { id: uid(), name, emoji: action.emoji || '🐷', target: Math.round(action.target), saved: 0 }] }
    }
    case 'UPDATE_SAVING': {
      const p = action.patch
      const name = p.name !== undefined ? clean(p.name, 40) : undefined
      if (name === '' || (p.target !== undefined && !(p.target > 0))) return state
      return { ...state, savings: mapById(state.savings, action.id, (s) => ({ ...s, ...p, ...(name ? { name } : {}) })) }
    }
    case 'DELETE_SAVING':
      return { ...state, savings: state.savings.filter((s) => s.id !== action.id) }
    case 'DEPOSIT_SAVING': {
      if (!action.amount) return state
      return {
        ...state,
        savings: mapById(state.savings, action.id, (s) => ({ ...s, saved: Math.max(0, s.saved + Math.round(action.amount)) })),
        activity: action.amount > 0 ? bump(state.activity, action.today, 1) : state.activity,
      }
    }

    case 'REPLACE':
      return rollover(action.data, action.today)
  }
}

/* ---------- Validación y migración ---------- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const arr = (v: unknown): Raw[] => (Array.isArray(v) ? v : [])
const obj = (v: unknown): Record<string, Raw> => (isObj(v) ? v : {})
const str = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback)
const num = (v: unknown, fallback = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback)
const optStr = (v: unknown) => (typeof v === 'string' && v ? v : undefined)
const strLists = (v: unknown): Record<string, string[]> =>
  Object.fromEntries(Object.entries(obj(v)).map(([k, list]) => [k, arr(list).filter((x) => typeof x === 'string')]))

const EMOJI_BY_NAME = Object.fromEntries(EXAMPLE_HABITS.map(([e, n]) => [n, e]))

/** Datos de la versión 1 (primera versión publicada) → versión 2. */
function migrateV1(d: Raw): Raw {
  const logDays = Object.keys(obj(d.habitLog)).sort()
  const since = logDays[0] && logDays[0] < d.lastDay ? logDays[0] : d.lastDay
  return {
    ...d,
    version: 2,
    settings: { ...DEFAULT_SETTINGS, userName: str(d.userName) },
    habits: arr(d.habits).map((h) => ({ ...h, emoji: EMOJI_BY_NAME[h?.name] ?? '✨', days: ALL_DAYS, createdOn: since })),
    tasks: arr(d.tasks).map((t) => ({ ...t, important: false })),
  }
}

/** Valida datos leídos de almacenamiento o de una copia de seguridad. Devuelve null si no son válidos. */
export function normalize(raw: unknown): AppData | null {
  if (!isObj(raw)) return null
  let d: Raw = raw
  if (d.version === 1 && Array.isArray(d.habits) && typeof d.lastDay === 'string') d = migrateV1(d)
  if (d.version !== 2 || typeof d.lastDay !== 'string' || !Array.isArray(d.habits)) return null

  const lastDay: DateKey = d.lastDay
  const okId = (x: Raw) => isObj(x) && typeof x.id === 'string'
  const settings = obj(d.settings)

  return {
    version: 2,
    onboarded: d.onboarded === true,
    lastDay,
    settings: {
      why: str(settings.why),
      theme: THEMES.includes(settings.theme) ? settings.theme : DEFAULT_SETTINGS.theme,
      accent: ACCENTS.includes(settings.accent) ? settings.accent : DEFAULT_SETTINGS.accent,
      sleepGoal: num(settings.sleepGoal, DEFAULT_SETTINGS.sleepGoal),
      userName: str(settings.userName),
      waterGoal: num(settings.waterGoal, DEFAULT_SETTINGS.waterGoal),
      focusMinutes: num(settings.focusMinutes, DEFAULT_SETTINGS.focusMinutes),
      monthlyBudget: num(settings.monthlyBudget, 0),
      socialGoal: num(settings.socialGoal, DEFAULT_SETTINGS.socialGoal),
      diaryLock:
        isObj(settings.diaryLock) && typeof settings.diaryLock.salt === 'string' && typeof settings.diaryLock.hash === 'string'
          ? { salt: settings.diaryLock.salt, hash: settings.diaryLock.hash }
          : null,
    },
    habits: arr(d.habits)
      .filter((h) => okId(h) && typeof h.name === 'string')
      .map((h) => {
        // Los hábitos son diarios: siempre los mismos, todos los días.
        return { id: h.id, name: h.name, emoji: str(h.emoji, '✨'), days: [...ALL_DAYS], createdOn: str(h.createdOn, lastDay) }
      }),
    habitLog: obj(d.habitLog),
    tasks: arr(d.tasks)
      .filter((t) => okId(t) && typeof t.text === 'string')
      .map((t) => ({ id: t.id, text: t.text, done: t.done === true, important: t.important === true, completedOn: optStr(t.completedOn) })),
    goals: arr(d.goals)
      .filter((g) => okId(g) && typeof g.text === 'string')
      .slice(0, MAX_GOALS)
      .map((g) => ({ id: g.id, text: g.text, done: g.done === true, completedOn: optStr(g.completedOn) })),
    goalsWeek: str(d.goalsWeek, weekStart(lastDay)),
    lifeGoals: arr(d.lifeGoals)
      .filter((g) => okId(g) && typeof g.title === 'string')
      .map((g) => ({
        id: g.id,
        title: g.title,
        area: str(g.area, 'mente') as AreaId,
        deadline: optStr(g.deadline),
        steps: arr(g.steps)
          .filter((s) => okId(s) && typeof s.text === 'string')
          .map((s) => ({ id: s.id, text: s.text, done: s.done === true, completedOn: optStr(s.completedOn) })),
        notes: Array.isArray(g.notes)
          ? arr(g.notes)
              .filter((n) => okId(n) && typeof n.text === 'string' && typeof n.day === 'string')
              .map((n) => ({ id: n.id, day: n.day, text: n.text }))
          : // Metas antiguas: los pasos cumplidos pasan a ser avances.
            arr(g.steps)
              .filter((s) => okId(s) && s.done === true && typeof s.text === 'string')
              .map((s) => ({ id: s.id, day: str(s.completedOn, str(g.createdOn, lastDay)), text: `✓ ${s.text}` }))
              .sort((a, b) => (a.day < b.day ? 1 : -1)),
        why: optStr(g.why),
        done: g.done === true,
        completedOn: optStr(g.completedOn),
        createdOn: str(g.createdOn, lastDay),
      })),
    journal: Object.fromEntries(
      Object.entries(obj(d.journal)).map(([day, e]: [string, Raw]) => {
        const mood = num(e?.mood)
        const gratitude = arr(e?.gratitude).map((g) => str(g))
        while (gratitude.length < 3) gratitude.push('')
        return [day, { mood: mood >= 1 && mood <= 5 ? (mood as Mood) : undefined, gratitude: gratitude.slice(0, 3), note: str(e?.note), title: optStr(e?.title), photos: [...new Set([...arr(e?.photos), e?.photo].filter((x): x is string => typeof x === 'string' && x !== ''))].slice(0, MAX_PHOTOS) }]
      }),
    ),
    water: obj(d.water),
    focus: obj(d.focus),
    transactions: arr(d.transactions)
      .filter((t) => okId(t) && (t.type === 'income' || t.type === 'expense') && num(t.amount) > 0 && typeof t.date === 'string')
      .map((t) => ({ id: t.id, type: t.type, amount: Math.round(t.amount), category: str(t.category, 'otros'), note: str(t.note), date: t.date })),
    savings: arr(d.savings)
      .filter((s) => okId(s) && typeof s.name === 'string')
      .map((s) => ({ id: s.id, name: s.name, emoji: str(s.emoji, '🐷'), target: num(s.target, 1), saved: num(s.saved) })),
    activity: obj(d.activity),
    intentions: Object.fromEntries(
      Object.entries(obj(d.intentions)).map(([day, list]) => [
        day,
        arr(list)
          .filter((x) => okId(x) && typeof x.text === 'string')
          .slice(0, MAX_INTENTIONS)
          .map((x) => ({ id: x.id, text: x.text, done: x.done === true })),
      ]),
    ),
    events: arr(d.events)
      .filter((e) => okId(e) && typeof e.title === 'string' && typeof e.date === 'string')
      .map((e) => ({ id: e.id, title: e.title, emoji: str(e.emoji, '📅'), date: e.date, yearly: e.yearly === true })),
    sleep: obj(d.sleep),
    mindful: obj(d.mindful),
    badges: arr(d.badges).filter((b) => typeof b === 'string'),
    taskLog: strLists(d.taskLog),
    goalLog: strLists(d.goalLog),
    noSpend: arr(d.noSpend).filter((x) => typeof x === 'string'),
    wishes: arr(d.wishes)
      .filter((w) => okId(w) && typeof w.name === 'string')
      .map((w) => ({
        id: w.id,
        name: w.name,
        emoji: str(w.emoji, '🛍️'),
        price: num(w.price),
        createdOn: str(w.createdOn, lastDay),
        waitDays: num(w.waitDays, 7),
        status: w.status === 'bought' || w.status === 'skipped' ? w.status : 'waiting',
        decidedOn: optStr(w.decidedOn),
      })),
    social: obj(d.social),
    urges: obj(d.urges),
    stories: Object.fromEntries(Object.entries(obj(d.stories)).filter(([, v]) => typeof v === 'string')) as Record<DateKey, string>,
    missions: Object.fromEntries(Object.entries(obj(d.missions)).filter(([, v]) => typeof v === 'string')) as Record<DateKey, string>,
    // Datos de antes de contar visitas: cada día con actividad cuenta como día en que entraste.
    visits: d.visits && typeof d.visits === 'object' ? obj(d.visits) : Object.fromEntries(Object.entries(obj(d.activity)).filter(([, n]) => Number(n) > 0).map(([k]) => [k, 1])),
  }
}
