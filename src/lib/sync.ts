/**
 * Reglas de sincronización (funciones puras, con tests).
 *
 * El dispositivo guarda junto a los datos una pequeña "ficha" (SyncMeta):
 *  - userId: de quién son los datos locales (undefined = nunca se han sincronizado)
 *  - rev:    versión de la nube en la última sincronización correcta
 *  - dirty:  hay cambios locales que aún no se han subido
 */
export interface SyncMeta {
  userId?: string
  rev: number | null
  dirty: boolean
}

export const SYNC_META_KEY = 'life-reset:sync'

export const emptyMeta = (): SyncMeta => ({ rev: null, dirty: false })

export function loadMeta(): SyncMeta {
  try {
    const raw = localStorage.getItem(SYNC_META_KEY)
    if (!raw) return emptyMeta()
    const m = JSON.parse(raw)
    return {
      userId: typeof m.userId === 'string' ? m.userId : undefined,
      rev: typeof m.rev === 'number' ? m.rev : null,
      dirty: m.dirty === true,
    }
  } catch {
    return emptyMeta()
  }
}

export function saveMeta(m: SyncMeta) {
  try {
    localStorage.setItem(SYNC_META_KEY, JSON.stringify(m))
  } catch {
    /* ignorar */
  }
}

export function clearMeta() {
  try {
    localStorage.removeItem(SYNC_META_KEY)
  } catch {
    /* ignorar */
  }
}

/**
 * push     → subir lo local
 * pull     → traer lo de la nube
 * noop     → ya está todo igual
 * conflict → hay datos distintos en ambos lados: preguntar a la persona
 */
export type SyncDecision = 'push' | 'pull' | 'noop' | 'conflict'

export function decideSync(args: {
  meta: SyncMeta
  userId: string
  /** ¿La persona ha usado la app en este dispositivo? (si no, lo local no vale nada) */
  localUsed: boolean
  remoteRev: number | null
}): SyncDecision {
  const { meta, userId, localUsed, remoteRev } = args

  // La cuenta aún no tiene nada en la nube: lo local se convierte en sus datos.
  if (remoteRev === null) return 'push'

  if (meta.userId === userId) {
    if (meta.rev === remoteRev) return meta.dirty ? 'push' : 'noop'
    // Otro dispositivo guardó después.
    return meta.dirty ? 'conflict' : 'pull'
  }

  // Datos locales de otra cuenta: nunca se mezclan.
  if (meta.userId && meta.userId !== userId) return 'pull'

  // Datos locales sin cuenta + datos en la nube.
  return localUsed ? 'conflict' : 'pull'
}
