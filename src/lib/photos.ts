import { useEffect, useState } from 'react'
import { uid } from './id'
import type { DateKey } from './types'

/**
 * Fotos del diario.
 * - Se comprimen en el dispositivo (máx. 1600 px, JPEG) para que ocupen ~150-300 KB.
 * - Se guardan en IndexedDB (funciona sin conexión y sin cuenta).
 * - Con cuenta, se suben a Supabase Storage y se descargan en otros dispositivos al verlas.
 * El documento de datos solo guarda el id de la foto, así la sincronización sigue siendo ligera.
 */

interface PhotoRecord {
  id: string
  blob: Blob
  uploaded: boolean
}

export interface RemotePhotos {
  upload: (id: string, blob: Blob) => Promise<void>
  download: (id: string) => Promise<Blob | null>
  remove: (id: string) => Promise<void>
}

const DB_NAME = 'life-reset'
const STORE = 'photos'
let remote: RemotePhotos | null = null
const urls = new Map<string, string>()
const listeners = new Set<() => void>()

export function setRemotePhotos(r: RemotePhotos | null) {
  remote = r
  listeners.forEach((l) => l())
}

function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db()
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode)
    const req = fn(t.objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

const getRec = (id: string) => tx<PhotoRecord | undefined>('readonly', (s) => s.get(id) as IDBRequest<PhotoRecord | undefined>)
const putRec = (r: PhotoRecord) => tx('readwrite', (s) => s.put(r))
const delRec = (id: string) => tx('readwrite', (s) => s.delete(id))
const allRecs = () => tx<PhotoRecord[]>('readonly', (s) => s.getAll() as IDBRequest<PhotoRecord[]>)

export const newPhotoId = (day: DateKey) => `${day}-${uid().slice(0, 8)}`

/** Reduce la foto a un JPEG ligero respetando la orientación. */
export async function compressImage(file: File, max = 1600, quality = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(async () => {
    const img = new Image()
    img.src = URL.createObjectURL(file)
    await img.decode()
    return img
  })
  const w = 'naturalWidth' in bitmap ? bitmap.naturalWidth : bitmap.width
  const h = 'naturalHeight' in bitmap ? bitmap.naturalHeight : bitmap.height
  const scale = Math.min(1, max / Math.max(w, h))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(w * scale)
  canvas.height = Math.round(h * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la foto'))), 'image/jpeg', quality))
}

/**
 * Guarda una foto nueva: se ve al instante y queda en el dispositivo;
 * la subida a la nube va en segundo plano (si falla, se reintenta en syncPendingPhotos).
 */
export async function savePhoto(id: string, blob: Blob) {
  urls.set(id, URL.createObjectURL(blob))
  listeners.forEach((l) => l())
  // Si IndexedDB no está disponible (p. ej. navegación privada), la foto sigue viéndose en esta sesión y se sube a la nube.
  const stored = await putRec({ id, blob, uploaded: false }).then(
    () => true,
    () => false,
  )
  if (remote) void uploadNow(id, blob, stored)
}

async function uploadNow(id: string, blob: Blob, stored: boolean) {
  try {
    await remote!.upload(id, blob)
    if (stored) await putRec({ id, blob, uploaded: true })
  } catch {
    /* sin conexión o nube no disponible: se reintenta al sincronizar */
  }
}

export async function deletePhoto(id: string) {
  const url = urls.get(id)
  if (url) URL.revokeObjectURL(url)
  urls.delete(id)
  await delRec(id).catch(() => undefined)
  await remote?.remove(id).catch(() => undefined)
}

/** URL para mostrar la foto: de IndexedDB o, si no está, descargándola de la nube. */
export async function photoUrl(id: string): Promise<string | null> {
  const cached = urls.get(id)
  if (cached) return cached
  const rec = await getRec(id).catch(() => undefined)
  let blob = rec?.blob ?? null
  if (!blob && remote) {
    blob = await remote.download(id).catch(() => null)
    if (blob) await putRec({ id, blob, uploaded: true }).catch(() => undefined)
  }
  if (!blob) return null
  const url = URL.createObjectURL(blob)
  urls.set(id, url)
  return url
}

/** Sube las fotos que se hicieron sin conexión o antes de crear la cuenta. */
export async function syncPendingPhotos() {
  if (!remote) return
  const pending = (await allRecs().catch(() => [])).filter((r) => !r.uploaded)
  for (const r of pending) {
    try {
      await remote.upload(r.id, r.blob)
      await putRec({ ...r, uploaded: true })
    } catch {
      return
    }
  }
}

/** Al cerrar sesión: las fotos se quitan de este dispositivo (siguen en la nube). */
export async function clearLocalPhotos() {
  urls.forEach((u) => URL.revokeObjectURL(u))
  urls.clear()
  await tx('readwrite', (s) => s.clear()).catch(() => undefined)
}

/**
 * Hook: URL de una foto.
 * undefined = cargando · null = no disponible en este dispositivo (ni en la nube).
 */
export function usePhoto(id: string | undefined): string | null | undefined {
  const [url, setUrl] = useState<string | null | undefined>(() => (id ? urls.get(id) : null))
  const [version, setVersion] = useState(0)
  useEffect(() => {
    const l = () => setVersion((v) => v + 1)
    listeners.add(l)
    return () => void listeners.delete(l)
  }, [])
  useEffect(() => {
    let alive = true
    if (!id) {
      setUrl(null)
      return
    }
    setUrl(urls.get(id))
    photoUrl(id).then(
      (u) => alive && setUrl(u),
      () => alive && setUrl(null),
    )
    return () => {
      alive = false
    }
  }, [id, version])
  return url
}
