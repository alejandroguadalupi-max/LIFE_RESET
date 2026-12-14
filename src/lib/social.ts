import { supabase } from './cloud'

/**
 * Ligas, reto diario e historias de la comunidad (Supabase).
 * Todo pasa por funciones del servidor (supabase/social.sql): las respuestas del reto
 * no llegan al móvil hasta que contestas y el tiempo lo mide el servidor.
 */

export class SocialError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

const MESSAGES: Record<string, string> = {
  not_authenticated: 'Inicia sesión para continuar.',
  needs_nickname: 'Antes elige cómo quieres que te vean.',
  nickname_too_short: 'El nombre debe tener al menos 2 letras.',
  name_too_short: 'El nombre de la liga debe tener al menos 2 letras.',
  too_many_owned: 'Ya has creado 5 ligas, el máximo.',
  too_many_leagues: 'Ya estás en 10 ligas, el máximo.',
  league_not_found: 'No hay ninguna liga con ese código. Revísalo.',
  league_full: 'Esa liga ya tiene 50 jugadores, el máximo.',
  not_owner: 'Solo quien creó la liga puede hacer eso.',
  not_member: 'Ya no estás en esa liga.',
  already_answered: 'Esa pregunta ya está contestada.',
  answer_previous_first: 'Contesta antes la pregunta anterior.',
  title_too_short: 'El título es demasiado corto.',
  body_too_short: 'Cuéntala con un poco más de detalle (mínimo 80 caracteres).',
  too_many_today: 'Ya has publicado 3 historias hoy. Vuelve mañana.',
  not_ready: 'Esto estará disponible muy pronto.',
}

function toError(err: { message?: string; code?: string } | null): SocialError {
  const raw = err?.message ?? ''
  // Las funciones todavía no existen en el servidor (falta ejecutar social.sql).
  if (err?.code === 'PGRST202' || err?.code === '42883' || err?.code === '42P01') return new SocialError('not_ready', MESSAGES.not_ready)
  const code = Object.keys(MESSAGES).find((k) => raw.includes(k))
  if (code) return new SocialError(code, MESSAGES[code])
  if (/fetch|network/i.test(raw)) return new SocialError('network', 'Sin conexión. Comprueba tu internet.')
  return new SocialError('unknown', 'Algo ha fallado. Inténtalo de nuevo.')
}

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new SocialError('not_ready', MESSAGES.not_ready)
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw toError(error)
  return data as T
}

export const errorText = (e: unknown) => (e instanceof SocialError ? e.message : 'Algo ha fallado. Inténtalo de nuevo.')

/* ---------- Perfil ---------- */

export const getProfile = () => rpc<{ nickname: string } | null>('get_my_profile')
export const setNickname = (nickname: string) => rpc<{ nickname: string }>('set_nickname', { p_nickname: nickname })

/* ---------- Ligas ---------- */

export interface LeagueSummary {
  id: string
  name: string
  emoji: string
  code: string
  is_owner: boolean
  members: number
}

export interface Player {
  me: boolean
  id: string
  nickname: string
  points: number
  days: number
  today_points: number | null
  played_today: boolean
  streak: number
}

export interface Standings {
  league: { id: string; name: string; emoji: string; code: string; is_owner: boolean }
  year: number
  today: string
  season_ends: string
  players: Player[]
}

export const myLeagues = () => rpc<LeagueSummary[]>('my_leagues')
export const createLeague = (name: string, emoji: string) => rpc<{ id: string; code: string }>('create_league', { p_name: name, p_emoji: emoji })
export const joinLeague = (code: string) => rpc<{ id: string; name: string; already: boolean }>('join_league', { p_code: code })
export const peekLeague = (code: string) => rpc<{ name: string; emoji: string; members: number } | null>('peek_league', { p_code: code })
export const leaveLeague = (id: string) => rpc<void>('leave_league', { p_league: id })
export const kickMember = (league: string, user: string) => rpc<void>('kick_member', { p_league: league, p_user: user })
export const leagueStandings = (id: string, year?: number) => rpc<Standings>('league_standings', { p_league: id, p_year: year ?? null })

/** Enlace de invitación: al abrirlo, la app propone unirse a la liga. */
export const inviteLink = (code: string) => `${window.location.origin}${window.location.pathname}?liga=${encodeURIComponent(code)}`

/* ---------- Reto diario ---------- */

export interface QuizQuestion {
  q: number
  kind: 'choice' | 'number'
  question: string
  options: string[] | null
  unit: string | null
  seconds: number
  seconds_left: number
}

export interface QuizReveal {
  q: number
  kind: 'choice' | 'number'
  question: string
  options: string[] | null
  unit: string | null
  your_answer: string | null
  correct: boolean
  points: number
  answer: string
  explanation: string
  source: string | null
}

export interface QuizResult {
  base: number
  multiplier: number
  total: number
  streak: number
  correct: number
}

export interface QuizState {
  day: string
  questions: number
  answered: QuizReveal[]
  pending: number | null
  result: QuizResult | null
  streak_if_play: number
}

export const quizToday = () => rpc<QuizState>('quiz_today')
export const quizStart = (q: number) => rpc<QuizQuestion>('quiz_start', { p_q: q })
export const quizAnswer = (q: number, answer: string) => rpc<{ reveal: QuizReveal; result: QuizResult | null }>('quiz_answer', { p_q: q, p_answer: answer })

/** Multiplicador por racha de días seguidos jugando (igual que en el servidor). */
export const multiplierFor = (streak: number) => (streak >= 30 ? 2 : streak >= 7 ? 1.5 : streak >= 3 ? 1.2 : 1)

/**
 * Limpia lo que escribe la persona para el servidor: «4,2» → 4.2, «1.500.000» → 1500000.
 * «1.500» se queda tal cual: el servidor prueba 1500 y 1,5 y se queda con la que más se acerque.
 */
export function cleanNumber(raw: string): string | null {
  let t = raw.trim().replace(/\s/g, '')
  if (!t) return null
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  else if ((t.match(/\./g) ?? []).length > 1) t = t.replace(/\./g, '')
  return /^-?\d+(\.\d+)?$/.test(t) ? t : null
}

/** Cuadradito para compartir: 🟩 acierto, 🟨 cerca, 🟥 fallo. */
export const squareFor = (r: QuizReveal) => (r.correct ? '🟩' : r.points > 0 ? '🟨' : '🟥')

/* ---------- Resumen del año ---------- */

export interface YearSummary {
  year: number
  points: number
  days: number
  best_day: { day: string; total: number } | null
  best_streak: number
  answered: number
  correct: number
  leagues: { name: string; emoji: string; members: number; rank: number }[]
}

export const yearSummary = (year: number) => rpc<YearSummary>('my_year_summary', { p_year: year })

/* ---------- Historias de la comunidad ---------- */

export interface CommunityStory {
  id: string
  author: string
  title: string
  body: string
  lesson: string | null
  created_at: string
  likes: number
}

export async function fetchCommunityStories(limit = 40): Promise<CommunityStory[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('community_stories')
    .select('id, author, title, body, lesson, created_at, likes')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw toError(error)
  return (data ?? []) as CommunityStory[]
}

export const postStory = (title: string, body: string, lesson: string, anonymous: boolean) =>
  rpc<{ id: string }>('post_story', { p_title: title, p_body: body, p_lesson: lesson, p_anonymous: anonymous })
export const deleteMyStory = (id: string) => rpc<void>('delete_my_story', { p_story: id })
export const myStoryMarks = () => rpc<{ mine: string[]; liked: string[] }>('my_story_marks')
export const likeStory = (id: string, like: boolean) => rpc<number>('like_story', { p_story: id, p_like: like })
export const reportStory = (id: string, reason: string) => rpc<void>('report_story', { p_story: id, p_reason: reason })

/** Compartir un texto: la hoja de compartir del móvil o, si no hay, copiarlo. */
export async function shareText(text: string): Promise<'shared' | 'copied' | 'failed'> {
  try {
    if (navigator.share) {
      await navigator.share({ text })
      return 'shared'
    }
  } catch (e) {
    if ((e as Error).name === 'AbortError') return 'failed'
  }
  try {
    await navigator.clipboard.writeText(text)
    return 'copied'
  } catch {
    return 'failed'
  }
}
