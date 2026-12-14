import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Camera, ImagePlus, Lock, Trash2, X } from 'lucide-react'
import { Card } from '../../components/Card'
import { Button, inputCls, Modal, useConfirm, useToast } from '../../components/ui'
import { compressImage, usePhoto } from '../../lib/photos'
import { fromKey } from '../../lib/date'
import {
  deleteDayPhoto,
  errorText,
  leaguePhotos,
  photoUrls,
  reactPhoto,
  REACTIONS,
  shareDayPhoto,
  type DayPhoto,
  type LeaguePhotos,
} from '../../lib/social'
import { useApp } from '../../state/AppContext'
import { useCloud } from '../../state/CloudContext'

function dayLabel(day: string, today: string) {
  const diff = Math.round((fromKey(today).getTime() - fromKey(day).getTime()) / 86400000)
  if (diff === 0) return 'Hoy'
  if (diff === 1) return 'Ayer'
  const t = fromKey(day).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}

const total = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0)

/** Fotos del día de la gente de una liga. Las de hoy se desbloquean al subir la tuya. */
export function DayPhotosCard({ leagueId, refreshKey = 0, onPosted }: { leagueId: string; refreshKey?: number; onPosted?: () => void }) {
  const [feed, setFeed] = useState<LeaguePhotos | null>(null)
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [sharing, setSharing] = useState(false)
  const [open, setOpen] = useState<DayPhoto | null>(null)

  const load = useCallback(async () => {
    try {
      const f = await leaguePhotos(leagueId)
      setFeed(f)
      setError('')
      const paths = f.photos.map((p) => p.path).filter((p): p is string => !!p)
      if (paths.length) setUrls(await photoUrls(paths))
    } catch (e) {
      setError(errorText(e))
    }
  }, [leagueId])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  if (error) return error === 'Esto estará disponible muy pronto.' ? null : <Card><p className="text-[14px] text-muted">{error}</p></Card>
  if (!feed) return <div className="h-44 animate-pulse rounded-[28px] bg-surface" />

  const today = feed.photos.filter((p) => p.day === feed.today)
  const lockedToday = today.filter((p) => p.locked)
  const older = feed.photos.filter((p) => p.day !== feed.today)
  const days = [...new Set(older.map((p) => p.day))]

  return (
    <section className="animate-fade-up overflow-hidden rounded-[28px] bg-surface ring-1 ring-black/[0.05]">
      <div className="flex items-center justify-between gap-3 px-5 pt-5">
        <div>
          <h2 className="text-[19px] font-extrabold text-ink">📸 Foto del día</h2>
          <p className="text-[13px] text-muted">{feed.posted_today ? 'Lo que ha hecho hoy tu liga.' : 'Una foto de tu día. Solo la ve tu liga.'}</p>
        </div>
        {feed.posted_today && (
          <button onClick={() => setSharing(true)} className="shrink-0 rounded-full bg-lilac px-3.5 py-2 text-[13px] font-bold text-lavender-dark">
            Cambiar
          </button>
        )}
      </div>

      {!feed.posted_today && (
        <button
          onClick={() => setSharing(true)}
          className="relative mx-5 mt-4 block w-[calc(100%-2.5rem)] overflow-hidden rounded-[22px] bg-gradient-to-br from-[#ff7a59] via-[#f43f8e] to-[#7c3aed] p-5 text-left text-white shadow-[0_14px_30px_-14px_rgba(244,63,142,0.7)]"
        >
          <span className="absolute -right-6 -top-6 text-[90px] opacity-20">📸</span>
          <span className="relative flex items-center gap-2 text-[17px] font-extrabold">
            <Camera size={20} /> Sube tu foto de hoy
          </span>
          <span className="relative mt-1 block text-[14px] leading-snug text-white/90">
            {lockedToday.length > 0
              ? `${lockedToday.map((p) => p.nickname).slice(0, 3).join(', ')}${lockedToday.length > 3 ? ' y más' : ''} ya ${lockedToday.length === 1 ? 'ha subido la suya' : 'han subido la suya'}. Sube la tuya para verlas.`
              : 'Sé el primero de tu liga. Las fotos de hoy solo se ven si subes la tuya.'}
          </span>
        </button>
      )}

      <div className="px-5 pb-5">
        {today.length > 0 && <PhotoRow label="Hoy" photos={today} urls={urls} onOpen={setOpen} />}
        {days.map((d) => (
          <PhotoRow key={d} label={dayLabel(d, feed.today)} photos={older.filter((p) => p.day === d)} urls={urls} onOpen={setOpen} />
        ))}
        {feed.photos.length === 0 && <p className="mt-4 text-[13px] text-muted">Aún no hay fotos esta semana.</p>}
      </div>

      <ShareSheet
        open={sharing}
        onClose={() => setSharing(false)}
        onShared={() => {
          setSharing(false)
          load()
          onPosted?.()
        }}
      />
      {open && (
        <PhotoViewer
          photo={open}
          url={open.path ? urls[open.path] : undefined}
          onClose={() => setOpen(null)}
          onChanged={() => {
            setOpen(null)
            load()
          }}
        />
      )}
    </section>
  )
}

function PhotoRow({ label, photos, urls, onOpen }: { label: string; photos: DayPhoto[]; urls: Record<string, string>; onOpen: (p: DayPhoto) => void }) {
  return (
    <div className="mt-4">
      <p className="text-[13px] font-bold text-muted">{label}</p>
      <div className="-mx-5 mt-2 flex gap-2.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {photos.map((p) => (
          <button
            key={p.id}
            disabled={p.locked}
            onClick={() => onOpen(p)}
            className="relative aspect-[3/4] w-[38%] max-w-[170px] shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-lilac to-lavender-light text-left"
          >
            {p.locked ? (
              <span className="absolute inset-0 grid place-items-center bg-gradient-to-br from-[#2b2350] to-[#6d4ad6] text-white">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-white/15 backdrop-blur">
                  <Lock size={18} />
                </span>
              </span>
            ) : (
              p.path && urls[p.path] && <img src={urls[p.path]} alt={`Foto de ${p.nickname}`} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
            )}
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2.5 pb-2 pt-6">
              <span className="block truncate text-[13px] font-bold text-white">{p.mine ? 'Tú' : p.nickname}</span>
              {total(p.reactions) > 0 && (
                <span className="block text-[12px] text-white/90">
                  {Object.entries(p.reactions)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 3)
                    .map(([e, n]) => `${e}${n > 1 ? n : ''}`)
                    .join(' ')}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

function PhotoViewer({ photo, url, onClose, onChanged }: { photo: DayPhoto; url?: string; onClose: () => void; onChanged: () => void }) {
  const toast = useToast()
  const confirm = useConfirm()
  const [mine, setMine] = useState(photo.my_reaction)
  const [counts, setCounts] = useState(photo.reactions)

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])

  const react = async (e: string) => {
    const next = mine === e ? null : e
    const c = { ...counts }
    if (mine) c[mine] = Math.max(0, (c[mine] ?? 1) - 1)
    if (next) c[next] = (c[next] ?? 0) + 1
    setCounts(c)
    setMine(next)
    try {
      await reactPhoto(photo.id, next)
    } catch (err) {
      toast({ emoji: '⚠️', message: errorText(err) })
    }
  }

  const remove = async () => {
    if (!(await confirm({ title: '¿Quitar tu foto de hoy?', confirmLabel: 'Quitar', danger: true }))) return
    try {
      await deleteDayPhoto(photo.id)
      onChanged()
    } catch (err) {
      toast({ emoji: '⚠️', message: errorText(err) })
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[70] flex animate-fade-in flex-col bg-black" role="dialog" aria-label={`Foto de ${photo.nickname}`}>
      <div className="flex items-center justify-between px-4 pb-2 pt-[max(12px,env(safe-area-inset-top))] text-white">
        <p className="text-[15px] font-bold">{photo.mine ? 'Tu foto' : photo.nickname}</p>
        <div className="flex gap-2">
          {photo.mine && (
            <button onClick={remove} aria-label="Quitar foto" className="grid h-10 w-10 place-items-center rounded-full bg-white/10">
              <Trash2 size={18} />
            </button>
          )}
          <button onClick={onClose} aria-label="Cerrar" className="grid h-10 w-10 place-items-center rounded-full bg-white/10">
            <X size={20} />
          </button>
        </div>
      </div>
      <div className="relative min-h-0 flex-1">{url && <img src={url} alt="" className="absolute inset-0 h-full w-full object-contain" />}</div>
      <div className="px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 text-white">
        {photo.caption && <p className="mb-3 text-center text-[16px] font-semibold">{photo.caption}</p>}
        {photo.mine ? (
          <p className="text-center text-[14px] text-white/80">
            {total(counts) === 0 ? 'Aún sin reacciones' : Object.entries(counts).filter(([, n]) => n > 0).map(([e, n]) => `${e} ${n}`).join('   ')}
          </p>
        ) : (
          <div className="flex justify-center gap-2">
            {REACTIONS.map((e) => (
              <button
                key={e}
                onClick={() => react(e)}
                aria-label={`Reaccionar con ${e}`}
                aria-pressed={mine === e}
                className={`flex h-12 min-w-12 items-center justify-center gap-1 rounded-full px-3 text-[22px] transition active:scale-90 ${mine === e ? 'bg-white/30 ring-2 ring-white' : 'bg-white/10'}`}
              >
                {e}
                {(counts[e] ?? 0) > 0 && <span className="text-[13px] font-bold">{counts[e]}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

function ShareSheet({ open, onClose, onShared }: { open: boolean; onClose: () => void; onShared: () => void }) {
  const { data, today } = useApp()
  const cloud = useCloud()
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [caption, setCaption] = useState('')
  const [busy, setBusy] = useState(false)
  const diary = data.journal[today]?.photos ?? []

  useEffect(() => {
    if (!open) {
      setBlob(null)
      setCaption('')
    }
  }, [open])
  useEffect(() => {
    if (!blob) return setPreview(null)
    const u = URL.createObjectURL(blob)
    setPreview(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])

  const pick = async (file: File | Blob) => {
    try {
      setBlob(await compressImage(file instanceof File ? file : new File([file], 'foto.jpg', { type: file.type }), 1280, 0.8))
    } catch {
      toast({ emoji: '⚠️', message: 'No se ha podido abrir esa foto.' })
    }
  }

  const send = async () => {
    if (!blob || !cloud.user || busy) return
    setBusy(true)
    try {
      await shareDayPhoto(cloud.user.id, blob, caption)
      toast({ emoji: '📸', message: 'Foto compartida con tu liga' })
      onShared()
    } catch (e) {
      toast({ emoji: '⚠️', message: errorText(e) })
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Tu foto de hoy">
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) pick(f)
          e.target.value = ''
        }}
      />
      {preview ? (
        <div className="relative mx-auto aspect-[3/4] w-full max-w-[280px] overflow-hidden rounded-2xl bg-cream">
          <img src={preview} alt="Vista previa" className="h-full w-full object-cover" />
          <button onClick={() => setBlob(null)} aria-label="Elegir otra" className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-black/50 text-white">
            <X size={18} />
          </button>
        </div>
      ) : (
        <>
          <button
            onClick={() => input.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-lavender/50 bg-lilac/40 py-8 text-[15px] font-bold text-lavender-dark"
          >
            <ImagePlus size={20} /> Hacer o elegir una foto
          </button>
          {diary.length > 0 && (
            <>
              <p className="mt-4 text-[13px] font-semibold text-muted">O una de tu diario de hoy</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {diary.map((id) => (
                  <DiaryThumb key={id} id={id} onPick={pick} />
                ))}
              </div>
            </>
          )}
        </>
      )}
      <input value={caption} onChange={(e) => setCaption(e.target.value)} maxLength={120} placeholder="Escribe algo (opcional)" className={`${inputCls} mt-4`} />
      <p className="mt-2 text-[12px] text-muted">Solo la ve la gente de tus ligas. Puedes cambiarla o quitarla cuando quieras.</p>
      <Button className="mt-4 w-full" disabled={!blob || busy} onClick={send}>
        {busy ? 'Subiendo…' : 'Compartir con mi liga'}
      </Button>
    </Modal>
  )
}

function DiaryThumb({ id, onPick }: { id: string; onPick: (b: Blob) => void }) {
  const url = usePhoto(id)
  if (!url) return <div className="aspect-square animate-pulse rounded-xl bg-cream" />
  return (
    <button onClick={async () => onPick(await (await fetch(url)).blob())} className="aspect-square overflow-hidden rounded-xl ring-1 ring-black/5">
      <img src={url} alt="Foto del diario" className="h-full w-full object-cover" />
    </button>
  )
}
