import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { authErrorMessage, cloudEnabled, fetchRemote, fetchRev, pushRemote, redirectUrl, supabase, type Remote } from '../lib/cloud'
import { normalize } from '../lib/logic'
import { clearLocalPhotos, setRemotePhotos, syncPendingPhotos } from '../lib/photos'
import { clearMeta, decideSync, loadMeta, saveMeta } from '../lib/sync'
import type { AppData } from '../lib/types'
import { useConfirm, useToast } from '../components/ui'
import { useApp } from './AppContext'

/**
 * Sincronización con la nube ("local-first"):
 * la app siempre lee y escribe en el navegador al instante; en segundo plano este proveedor
 * sube los cambios a Supabase y trae los de otros dispositivos.
 */

export type CloudStatus = 'off' | 'signed-out' | 'syncing' | 'synced' | 'offline' | 'error'

export interface CloudUser {
  id: string
  email: string
}

interface CloudState {
  enabled: boolean
  /** true mientras se comprueba si hay sesión guardada */
  loading: boolean
  user: CloudUser | null
  status: CloudStatus
  lastSync: Date | null
  /** La persona ha llegado desde el email de "cambiar contraseña" */
  recovery: boolean
  backup: { savedAt: string; data: AppData } | null
  signIn: (email: string, password: string) => Promise<string | null>
  signUp: (email: string, password: string) => Promise<{ error: string | null; needsConfirm: boolean }>
  sendReset: (email: string) => Promise<string | null>
  updatePassword: (password: string) => Promise<string | null>
  endRecovery: () => void
  signOut: () => Promise<void>
  deleteAccount: () => Promise<string | null>
  syncNow: () => void
  restoreBackup: () => void
  dismissBackup: () => void
}

const CloudContext = createContext<CloudState | null>(null)

export function useCloud(): CloudState {
  const ctx = useContext(CloudContext)
  if (!ctx) throw new Error('useCloud debe usarse dentro de <CloudProvider>')
  return ctx
}

const BACKUP_KEY = 'life-reset:backup'
const PHOTO_BUCKET = 'photos'
const PUSH_DELAY = 1200
const POLL_EVERY = 60_000

/** ¿Se ha usado la app en este dispositivo? Si no, lo local se puede sustituir sin preguntar. */
export function localUsed(d: AppData): boolean {
  if (!d.onboarded) return false
  return (
    Object.keys(d.activity).length > 0 ||
    d.tasks.length > 0 ||
    d.goals.length > 0 ||
    d.lifeGoals.length > 0 ||
    d.transactions.length > 0 ||
    d.savings.length > 0 ||
    Object.keys(d.journal).length > 0 ||
    Object.keys(d.intentions).length > 0 ||
    d.events.length > 0
  )
}

function readBackup(): CloudState['backup'] {
  try {
    const raw = localStorage.getItem(BACKUP_KEY)
    if (!raw) return null
    const b = JSON.parse(raw)
    const data = normalize(b.data)
    return data && typeof b.savedAt === 'string' ? { savedAt: b.savedAt, data } : null
  } catch {
    return null
  }
}

export function CloudProvider({ children }: { children: ReactNode }) {
  const { data, actions } = useApp()
  const confirm = useConfirm()
  const toast = useToast()
  const toastRef = useRef(toast)
  toastRef.current = toast

  const [loading, setLoading] = useState(cloudEnabled)
  const [user, setUser] = useState<CloudUser | null>(null)
  const [status, setStatus] = useState<CloudStatus>(cloudEnabled ? 'signed-out' : 'off')
  const [lastSync, setLastSync] = useState<Date | null>(null)
  const [recovery, setRecovery] = useState(false)
  const [backup, setBackup] = useState(readBackup)

  const dataRef = useRef(data)
  dataRef.current = data
  const userRef = useRef(user)
  userRef.current = user
  /** JSON de lo último que sabemos que está igual en la nube. */
  const syncedJson = useRef<string | null>(null)
  /** El siguiente cambio de datos viene de la nube: no hay que volver a subirlo. */
  const applyingRemote = useRef(false)
  /** Ya se ha hecho la sincronización inicial de esta sesión. */
  const ready = useRef(false)
  /** Cola: las operaciones con la nube nunca se solapan. */
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  const enqueue = useCallback(<T,>(fn: () => Promise<T>) => {
    const p = queue.current.then(fn, fn)
    queue.current = p.catch(() => undefined)
    return p
  }, [])

  const markSynced = useCallback((userId: string, rev: number, json: string | null) => {
    saveMeta({ userId, rev, dirty: false })
    if (json !== null) syncedJson.current = json
    setStatus('synced')
    setLastSync(new Date())
  }, [])

  const failed = useCallback((err: unknown) => {
    console.warn('[LIFE RESET] sincronización', err)
    setStatus(navigator.onLine ? 'error' : 'offline')
  }, [])

  /** Sustituye lo local por lo de la nube. */
  const applyRemote = useCallback(
    (userId: string, remote: Remote) => {
      if (!remote.data) return
      applyingRemote.current = true
      actions.replace(remote.data)
      markSynced(userId, remote.rev, null)
    },
    [actions, markSynced],
  )

  const keepBackup = useCallback((d: AppData) => {
    const b = { savedAt: new Date().toISOString(), data: d }
    try {
      localStorage.setItem(BACKUP_KEY, JSON.stringify(b))
    } catch {
      /* ignorar */
    }
    setBackup(b)
  }, [])

  /** Hay datos distintos aquí y en la nube: que decida la persona. Lo descartado queda como copia. */
  const resolveConflict = useCallback(
    async (u: CloudUser, remote: Remote) => {
      setStatus('syncing')
      const useCloudData = await confirm({
        title: 'Tienes datos en dos sitios',
        message: `Este dispositivo y tu cuenta (${u.email}) tienen datos distintos. ¿Cuáles quieres usar?`,
        confirmLabel: 'Los de mi cuenta',
        cancelLabel: 'Los de este dispositivo',
        dismissible: false,
      })
      const local = dataRef.current
      if (useCloudData) {
        keepBackup(local)
        applyRemote(u.id, remote)
        toast({ emoji: '☁️', message: 'Datos de tu cuenta cargados' })
      } else {
        if (remote.data) keepBackup(remote.data)
        const json = JSON.stringify(local)
        const res = await pushRemote(u.id, local, remote.rev)
        if (res.ok) {
          markSynced(u.id, res.rev, json)
          toast({ emoji: '☁️', message: 'Datos de este dispositivo guardados en tu cuenta' })
        } else {
          // Alguien guardó justo ahora: se vuelve a preguntar con lo más reciente.
          const fresh = await fetchRemote(u.id)
          if (fresh) await resolveConflict(u, fresh)
        }
      }
    },
    [applyRemote, confirm, keepBackup, markSynced, toast],
  )

  /** Sube lo local si ha cambiado desde la última sincronización. */
  const push = useCallback(
    () =>
      enqueue(async () => {
        const u = userRef.current
        if (!u || !ready.current) return
        const local = dataRef.current
        const json = JSON.stringify(local)
        const meta = loadMeta() // siempre desde localStorage: puede haberlo cambiado otra pestaña
        if (json === syncedJson.current) {
          if (meta.dirty) saveMeta({ ...meta, dirty: false })
          return
        }
        saveMeta({ ...meta, userId: u.id, dirty: true })
        setStatus('syncing')
        try {
          const res = await pushRemote(u.id, local, meta.userId === u.id ? meta.rev : null)
          if (res.ok) {
            markSynced(u.id, res.rev, json)
            // Si hubo más cambios mientras subía, se suben en la siguiente vuelta.
            if (dataRef.current !== local) saveMeta({ userId: u.id, rev: res.rev, dirty: true })
          } else {
            const remote = await fetchRemote(u.id)
            if (remote) await resolveConflict(u, remote)
          }
        } catch (err) {
          failed(err)
        }
      }),
    [enqueue, failed, markSynced, resolveConflict],
  )

  /** Mira si otro dispositivo ha guardado algo (y si hay cambios locales pendientes, los sube). */
  const pull = useCallback(
    () =>
      enqueue(async () => {
        const u = userRef.current
        if (!u || !ready.current) return
        try {
          const meta = loadMeta()
          if (meta.dirty || JSON.stringify(dataRef.current) !== syncedJson.current) return void push()
          const rev = await fetchRev(u.id)
          if (rev === null) return void push()
          if (rev === meta.rev) {
            setStatus('synced')
            setLastSync(new Date())
            return
          }
          const remote = await fetchRemote(u.id)
          if (!remote) return
          if (loadMeta().dirty) await resolveConflict(u, remote)
          else applyRemote(u.id, remote)
        } catch (err) {
          failed(err)
        }
      }),
    [applyRemote, enqueue, failed, push, resolveConflict],
  )

  /** Primera sincronización al iniciar sesión o abrir la app con sesión guardada. */
  const initialSync = useCallback(
    (u: CloudUser) =>
      enqueue(async () => {
        ready.current = false
        setStatus('syncing')
        try {
          const remote = await fetchRemote(u.id)
          const decision = decideSync({ meta: loadMeta(), userId: u.id, localUsed: localUsed(dataRef.current), remoteRev: remote?.rev ?? null })
          ready.current = true
          if (decision === 'pull' && remote) applyRemote(u.id, remote)
          else if (decision === 'conflict' && remote) await resolveConflict(u, remote)
          else if (decision === 'noop' && remote) {
            markSynced(u.id, remote.rev, null)
            syncedJson.current = null // se compara y, si algo cambió sin llegar a subirse, se sube
            void push()
          } else {
            // push: la cuenta aún no tiene datos en la nube; lo local pasa a ser suyo
            saveMeta({ userId: u.id, rev: null, dirty: true })
            syncedJson.current = null
            void push()
          }
        } catch (err) {
          ready.current = true
          failed(err)
        }
      }),
    [applyRemote, enqueue, failed, markSynced, push, resolveConflict],
  )

  /* ---------- Sesión ---------- */

  useEffect(() => {
    if (!supabase) return
    let alive = true
    const hadCode = new URLSearchParams(window.location.search).has('code')
    const urlError = new URLSearchParams(window.location.search).get('error_description')

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!alive) return
      setUser(session?.user ? { id: session.user.id, email: session.user.email ?? '' } : null)
      setLoading(false)
      // Limpia ?code=… de la URL tras volver de un email.
      if (hadCode || urlError) history.replaceState(null, '', window.location.pathname + window.location.hash)
      if (urlError) toastRef.current({ emoji: '⚠️', message: 'El enlace ha caducado o ya se usó. Pide uno nuevo.' })
      else if (hadCode && !session) toastRef.current({ emoji: '✅', message: 'Email confirmado. Ya puedes iniciar sesión.' })
    })

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      const next = session?.user ? { id: session.user.id, email: session.user.email ?? '' } : null
      setUser((prev) => (prev?.id === next?.id && prev?.email === next?.email ? prev : next))
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  }, [])

  // Sincronización inicial cada vez que cambia la cuenta.
  useEffect(() => {
    if (!cloudEnabled) return
    if (!user) {
      ready.current = false
      syncedJson.current = null
      setStatus('signed-out')
      setRemotePhotos(null)
      return
    }
    // Fotos del diario: carpeta privada de cada usuario en Supabase Storage.
    const bucket = supabase!.storage.from(PHOTO_BUCKET)
    const path = (id: string) => `${user.id}/${id}.jpg`
    setRemotePhotos({
      upload: async (id, blob) => {
        const { error } = await bucket.upload(path(id), blob, { upsert: true, contentType: 'image/jpeg' })
        if (error) throw error
      },
      download: async (id) => {
        const { data: blob, error } = await bucket.download(path(id))
        if (error) return null
        return blob
      },
      remove: async (id) => {
        await bucket.remove([path(id)])
      },
    })
    void initialSync(user).then(() => syncPendingPhotos())
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  // Cada cambio local se sube al poco rato.
  useEffect(() => {
    if (!user) return
    if (applyingRemote.current) {
      applyingRemote.current = false
      syncedJson.current = JSON.stringify(data)
      return
    }
    if (!ready.current) return
    // Se marca como pendiente al instante: si se cierra la app antes de subirlo, no se pierde.
    const meta = loadMeta()
    if (meta.userId === user.id && !meta.dirty) saveMeta({ ...meta, dirty: true })
    const t = window.setTimeout(() => void push(), PUSH_DELAY)
    return () => window.clearTimeout(t)
  }, [data, user, push])

  // Comprueba la nube al volver a la app, al recuperar conexión y cada minuto.
  useEffect(() => {
    if (!user) return
    const onVisible = () => (document.hidden ? void push() : void pull())
    const onOnline = () => void pull()
    const onOffline = () => setStatus('offline')
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    const id = window.setInterval(() => !document.hidden && void pull(), POLL_EVERY)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.clearInterval(id)
    }
  }, [user, push, pull])

  /* ---------- Acciones de cuenta ---------- */

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password })
    return error ? authErrorMessage(error) : null
  }, [])

  const signUp = useCallback(async (email: string, password: string) => {
    const { data: res, error } = await supabase!.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: redirectUrl() } })
    if (error) return { error: authErrorMessage(error), needsConfirm: false }
    // Con "Confirm email" activado, Supabase no da error si el email ya existe: devuelve un usuario sin identidades.
    if (res.user && res.user.identities?.length === 0) return { error: 'Ya existe una cuenta con ese email. Inicia sesión.', needsConfirm: false }
    return { error: null, needsConfirm: !res.session }
  }, [])

  const sendReset = useCallback(async (email: string) => {
    const { error } = await supabase!.auth.resetPasswordForEmail(email.trim(), { redirectTo: redirectUrl() })
    return error ? authErrorMessage(error) : null
  }, [])

  const updatePassword = useCallback(async (password: string) => {
    const { error } = await supabase!.auth.updateUser({ password })
    if (error) return authErrorMessage(error)
    setRecovery(false)
    return null
  }, [])

  const forgetDevice = useCallback(() => {
    ready.current = false
    syncedJson.current = null
    clearMeta()
    try {
      localStorage.removeItem(BACKUP_KEY)
    } catch {
      /* ignorar */
    }
    setBackup(null)
    setRemotePhotos(null)
    void clearLocalPhotos()
    actions.resetAll()
  }, [actions])

  const signOut = useCallback(async () => {
    await push()
    if (loadMeta().dirty) {
      const ok = await confirm({
        title: 'Hay cambios sin guardar en la nube',
        message: 'No hay conexión y los últimos cambios aún no se han subido. Si cierras sesión ahora, se perderán.',
        confirmLabel: 'Cerrar sesión igualmente',
        danger: true,
      })
      if (!ok) return
    }
    await supabase!.auth.signOut({ scope: 'local' })
    forgetDevice()
    toast({ emoji: '👋', message: 'Sesión cerrada. Tus datos siguen en tu cuenta.' })
  }, [confirm, forgetDevice, push, toast])

  const deleteAccount = useCallback(async () => {
    // Primero las fotos (Storage no se borra desde SQL), luego la cuenta y sus datos.
    const u = userRef.current
    if (u) {
      try {
        const bucket = supabase!.storage.from(PHOTO_BUCKET)
        const { data: files } = await bucket.list(u.id, { limit: 1000 })
        if (files?.length) await bucket.remove(files.map((f) => `${u.id}/${f.name}`))
        for (const name of ['league-photos', 'avatars']) {
          const shared = supabase!.storage.from(name)
          const { data: mine } = await shared.list(u.id, { limit: 1000 })
          if (mine?.length) await shared.remove(mine.map((f) => `${u.id}/${f.name}`))
        }
      } catch {
        // Si Storage falla, la cuenta se borra igualmente.
      }
    }
    const { error } = await supabase!.rpc('delete_my_account')
    if (error) return authErrorMessage(error)
    await supabase!.auth.signOut({ scope: 'local' })
    forgetDevice()
    return null
  }, [forgetDevice])

  const restoreBackup = useCallback(() => {
    if (!backup) return
    const current = dataRef.current
    actions.replace({ ...backup.data, onboarded: true })
    keepBackup(current) // lo de ahora pasa a ser la copia: se puede volver atrás
  }, [actions, backup, keepBackup])

  const dismissBackup = useCallback(() => {
    try {
      localStorage.removeItem(BACKUP_KEY)
    } catch {
      /* ignorar */
    }
    setBackup(null)
  }, [])

  const value = useMemo<CloudState>(
    () => ({
      enabled: cloudEnabled,
      loading,
      user,
      status,
      lastSync,
      recovery,
      backup,
      signIn,
      signUp,
      sendReset,
      updatePassword,
      endRecovery: () => setRecovery(false),
      signOut,
      deleteAccount,
      syncNow: () => void pull(),
      restoreBackup,
      dismissBackup,
    }),
    [loading, user, status, lastSync, recovery, backup, signIn, signUp, sendReset, updatePassword, signOut, deleteAccount, pull, restoreBackup, dismissBackup],
  )

  return <CloudContext.Provider value={value}>{children}</CloudContext.Provider>
}
