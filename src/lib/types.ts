/** Fecha local en formato YYYY-MM-DD. */
export type DateKey = string
/** Mes en formato YYYY-MM. */
export type MonthKey = string

export type AreaId = 'salud' | 'mente' | 'relaciones' | 'carrera' | 'finanzas' | 'ocio'
export type Mood = 1 | 2 | 3 | 4 | 5

export interface Habit {
  id: string
  name: string
  emoji: string
  /** Días en los que toca: 0 = lunes … 6 = domingo. */
  days: number[]
  /** Desde cuándo existe (los días anteriores no cuentan en sus estadísticas). */
  createdOn: DateKey
}

export interface Task {
  id: string
  text: string
  done: boolean
  important: boolean
  completedOn?: DateKey
}

export interface Goal {
  id: string
  text: string
  done: boolean
  completedOn?: DateKey
}

export interface Step {
  id: string
  text: string
  done: boolean
  completedOn?: DateKey
}

/** Lo que has hecho un día para acercarte a una meta. */
export interface GoalNote {
  id: string
  day: DateKey
  text: string
}

export interface LifeGoal {
  id: string
  title: string
  /** Por qué es importante para ti. */
  why?: string
  area: AreaId
  deadline?: DateKey
  steps: Step[]
  /** Diario de avances: lo que vas haciendo para acercarte. */
  notes: GoalNote[]
  done: boolean
  completedOn?: DateKey
  createdOn: DateKey
}

export interface JournalEntry {
  mood?: Mood
  /** El titular del día: una frase para recordarlo. */
  title?: string
  gratitude: string[]
  /** "¿Qué tal fue tu día?" */
  note: string
  /** Ids de las fotos del día; la primera es la portada (las imágenes se guardan aparte: IndexedDB + Supabase Storage). */
  photos: string[]
}

/** Algo que te apetece comprar: esperas unos días antes de decidir (antídoto contra la compra impulsiva). */
export interface Wish {
  id: string
  name: string
  emoji: string
  /** Céntimos. */
  price: number
  createdOn: DateKey
  waitDays: number
  status: 'waiting' | 'bought' | 'skipped'
  decidedOn?: DateKey
}

export type TxType = 'income' | 'expense'

export interface Transaction {
  id: string
  type: TxType
  /** Importe en céntimos (siempre positivo). */
  amount: number
  category: string
  note: string
  date: DateKey
}

export interface SavingsGoal {
  id: string
  name: string
  emoji: string
  /** Céntimos. */
  target: number
  saved: number
}

export type Theme = 'system' | 'light' | 'dark'
export type Accent = 'lavanda' | 'oceano' | 'rosa' | 'esmeralda' | 'ambar' | 'grafito'

export interface Intention {
  id: string
  text: string
  done: boolean
}

/** Fecha importante con cuenta atrás (cumpleaños, viaje, examen…). */
export interface LifeEvent {
  id: string
  title: string
  emoji: string
  date: DateKey
  /** Se repite cada año (cumpleaños, aniversarios). */
  yearly: boolean
}

/** Código del diario: solo se guarda su huella (PBKDF2), nunca el código. */
export interface DiaryLock {
  salt: string
  hash: string
}

export interface Settings {
  /** Tu porqué: la frase que te recuerda para qué haces todo esto. */
  why: string
  theme: Theme
  accent: Accent
  /** Horas de sueño objetivo. */
  sleepGoal: number
  userName: string
  waterGoal: number
  focusMinutes: number
  /** Presupuesto mensual de gastos en céntimos (0 = sin presupuesto). */
  monthlyBudget: number
  /** Minutos máximos al día en redes sociales que la persona se propone. */
  socialGoal: number
  /** Si tiene valor, el diario pide un código para abrirse. */
  diaryLock: DiaryLock | null
}

/**
 * Todo lo que guarda la app: un único documento JSON por usuario,
 * pensado para poder guardarse tal cual en una base de datos más adelante.
 */
export interface AppData {
  version: 2
  onboarded: boolean
  /** Último día en que se abrió la app; sirve para detectar el cambio de día. */
  lastDay: DateKey
  settings: Settings
  habits: Habit[]
  /** Historial: ids de hábitos completados cada día. */
  habitLog: Record<DateKey, string[]>
  tasks: Task[]
  goals: Goal[]
  /** Lunes de la semana a la que pertenecen los objetivos semanales. */
  goalsWeek: DateKey
  lifeGoals: LifeGoal[]
  journal: Record<DateKey, JournalEntry>
  /** Vasos de agua por día. */
  water: Record<DateKey, number>
  /** Minutos de concentración por día. */
  focus: Record<DateKey, number>
  transactions: Transaction[]
  savings: SavingsGoal[]
  /** Nº de acciones realizadas cada día. Base de rachas, mapa de calor y resumen semanal. */
  activity: Record<DateKey, number>
  /** Propósitos del día (máx. 3 por día). */
  intentions: Record<DateKey, Intention[]>
  events: LifeEvent[]
  /** Horas dormidas la noche anterior a cada día. */
  sleep: Record<DateKey, number>
  /** Minutos de respiración consciente por día. */
  mindful: Record<DateKey, number>
  /** Logros ya celebrados (para no repetir la celebración). */
  badges: string[]
  /** Historial: textos de tareas completadas cada día (las tareas hechas se limpian al cambiar de día). */
  taskLog: Record<DateKey, string[]>
  /** Historial: propósitos semanales cumplidos, por lunes de cada semana. */
  goalLog: Record<DateKey, string[]>
  /** Días marcados como "hoy no he gastado nada". */
  noSpend: DateKey[]
  wishes: Wish[]
  /** Minutos en redes sociales cada día (lo apunta la persona). */
  social: Record<DateKey, number>
  /** Veces que venciste las ganas de abrir redes, por día. */
  urges: Record<DateKey, number>
  /** Historia de superación leída cada día (id de la historia). */
  stories: Record<DateKey, string>
  /** Misión del día cumplida (id de la misión), por día. */
  missions: Record<DateKey, string>
  /** Días en que se abrió la app (base de la racha y del cuadro de constancia). */
  visits: Record<DateKey, number>
}
