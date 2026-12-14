import { useEffect, useState } from 'react'
import { AVATAR_BUCKET, cachedUrl, signedUrls } from '../../lib/social'

const COLORS = ['#f43f5e', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899']

export function avatarColor(name: string) {
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return COLORS[h % COLORS.length]
}

/** Enlace temporal de una foto de un bucket privado (null mientras carga o si no hay). */
export function useSignedUrl(bucket: string, path: string | null | undefined) {
  const [url, setUrl] = useState<string | null>(() => (path ? (cachedUrl(bucket, path) ?? null) : null))
  useEffect(() => {
    if (!path) return setUrl(null)
    const hit = cachedUrl(bucket, path)
    if (hit) return setUrl(hit)
    let alive = true
    signedUrls(bucket, [path])
      .then((r) => alive && setUrl(r[path] ?? null))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [bucket, path])
  return url
}

/** Foto de perfil (o la inicial con un color, si no tiene). */
export function Avatar({ name, path, size = 48, className = '' }: { name: string; path?: string | null; size?: number; className?: string }) {
  const url = useSignedUrl(AVATAR_BUCKET, path)
  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full font-extrabold text-white ${className}`}
      style={{ width: size, height: size, background: url ? '#e4e4e7' : avatarColor(name), fontSize: Math.round(size * 0.4) }}
    >
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : name.charAt(0).toUpperCase()}
    </span>
  )
}

/** Recorta al centro en cuadrado y lo deja en JPEG pequeño (para la foto de perfil). */
export async function squareJpeg(file: Blob, size = 400): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const side = Math.min(bmp.width, bmp.height)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = Math.min(size, side)
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height)
  bmp.close?.()
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('jpeg'))), 'image/jpeg', 0.85))
}
