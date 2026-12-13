import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { normalize } from './logic'
import type { AppData } from './types'

/**
 * Conexión con Supabase (cuentas + base de datos).
 * Si faltan las variables VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY la app funciona igual, solo en local.
 */
const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const cloudEnabled = Boolean(URL_ && KEY)

export const supabase: SupabaseClient | null = cloudEnabled
  ? createClient(URL_!, KEY!, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'life-reset:auth',
      },
    })
  : null

/** URL a la que vuelven los enlaces de los emails (confirmación, cambio de contraseña). */
export const redirectUrl = () => window.location.origin + window.location.pathname

export interface Remote {
  data: AppData | null
  rev: number
}

const TABLE = 'life_data'

/** Lee la fila del usuario. null = todavía no tiene datos en la nube. */
export async function fetchRemote(userId: string): Promise<Remote | null> {
  const { data, error } = await supabase!.from(TABLE).select('data, rev').eq('user_id', userId).maybeSingle()
  if (error) throw error
  if (!data) return null
  return { data: normalize(data.data), rev: Number(data.rev) }
}

/** Solo el número de versión: comprobación barata para saber si otro dispositivo ha guardado algo. */
export async function fetchRev(userId: string): Promise<number | null> {
  const { data, error } = await supabase!.from(TABLE).select('rev').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return data ? Number(data.rev) : null
}

export type PushResult = { ok: true; rev: number } | { ok: false; conflict: true }

/**
 * Guarda en la nube solo si la versión remota sigue siendo `baseRev` (control optimista).
 * baseRev = null → crea la fila. Si otro dispositivo se adelantó devuelve { conflict }.
 */
export async function pushRemote(userId: string, data: AppData, baseRev: number | null): Promise<PushResult> {
  if (baseRev === null) {
    const { error } = await supabase!.from(TABLE).insert({ user_id: userId, data, rev: 1 })
    if (error) {
      if (error.code === '23505') return { ok: false, conflict: true } // ya existía
      throw error
    }
    return { ok: true, rev: 1 }
  }
  const next = baseRev + 1
  const { data: rows, error } = await supabase!.from(TABLE).update({ data, rev: next }).eq('user_id', userId).eq('rev', baseRev).select('rev')
  if (error) throw error
  if (!rows || rows.length === 0) return { ok: false, conflict: true }
  return { ok: true, rev: next }
}

/** Traduce los errores de Supabase Auth a mensajes claros. */
export function authErrorMessage(err: unknown): string {
  const raw = (err as { message?: string; code?: string })?.message ?? ''
  const code = (err as { code?: string })?.code ?? ''
  const m = raw.toLowerCase()
  if (code === 'invalid_credentials' || m.includes('invalid login')) return 'Email o contraseña incorrectos.'
  if (code === 'user_already_exists' || m.includes('already registered')) return 'Ya existe una cuenta con ese email. Inicia sesión.'
  if (code === 'email_not_confirmed' || m.includes('not confirmed')) return 'Confirma tu email: te enviamos un enlace al registrarte.'
  if (code === 'weak_password' || m.includes('password should')) return 'La contraseña debe tener al menos 6 caracteres.'
  if (code === 'same_password') return 'La nueva contraseña debe ser distinta de la anterior.'
  if (code.includes('rate_limit') || m.includes('rate limit') || m.includes('security purposes')) return 'Demasiados intentos. Espera un minuto y vuelve a probar.'
  if (code === 'validation_failed' || m.includes('invalid format') || m.includes('email address')) return 'Revisa el email: no parece válido.'
  if (m.includes('fetch') || m.includes('network')) return 'Sin conexión. Comprueba tu internet.'
  return raw || 'Algo ha fallado. Inténtalo de nuevo.'
}
