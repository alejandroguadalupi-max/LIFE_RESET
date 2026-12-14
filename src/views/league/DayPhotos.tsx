import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ImagePlus, Lock, Plus, Trash2, X } from 'lucide-react'
import { Card } from '../../components/Card'
import { Button, inputCls, Modal, useConfirm, useToast } from '../../components/ui'
import { compressImage, usePhoto } from '../../lib/photos'
import { missionFor } from '../../lib/missions'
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
import { Avatar } from './Avatar'

/* ---------- Qué fotos has visto ya (en este dispositivo) ---------- */

const SEEN_KEY = 'life-reset:seen-stories'
function readSeen(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}')
  } catch {
    return {}
  }
}
function markSeen(id: string) {
  const s = readSeen()
  if (s[id]) return
  const old = Date.now() - 3 * 86400000
  const next: Record<string, number> = { [id]: Date.now() }
  for (const [k, t] of Object.entries(s)) if (t > old) next[k] = t
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(next))
  } catch {
    /* sin espacio: da igual */
  }
}

interface Group {
  owner: string
  nickname: string
  avatar: string | null
  mine: boolean
  /** De más antigua a más nueva (ayer, hoy). */
  photos: DayPhoto[]
}

function groupPhotos(photos: DayPhoto[]): Group[] {
  const map = new Map<string, Group>()
  for (const p of [...photos].sort((a, b) => (a.day + a.created_at < b.day + b.created_at ? -1 : 1))) {
    const key = p.owner ?? p.nickname // (servidor con la versión anterior: sin «owner»)
    const g = map.get(key) ?? { owner: key, nickname: p.nickname, avatar: p.avatar ?? null, mine: p.mine, photos: [] }
    g.photos.push(p)
    map.set(key, g)
  }
  return [...map.values()]
}

const visible = (g: Group) => g.photos.filter((p) => !p.locked)

/** Fotos del día de la liga, como historias (hoy y ayer). Las de hoy se desbloquean al subir la tuya. */
export function DayPhotosCard({
  leagueId,
  refreshKey = 0,
  onPosted,
  myName,
  myAvatar,
}: {
  leagueId: string
  refreshKey?: number
  onPosted?: () => void
  myName: string
  myAvatar: string | null
}) {
  const { today } = useApp()
  const toast = useToast()
  const [feed, setFeed] = useState<LeaguePhotos | null>(null)
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [sharing, setSharing] = useState(false)
  const [open, setOpen] = useState<{ groups: Group[]; start: number } | null>(null)
  const [, setSeenTick] = useState(0)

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

  const groups = useMemo(() => (feed ? groupPhotos(feed.photos) : []), [feed])

  if (error) return error === 'Esto estará disponible muy pronto.' ? null : <Card><p className="text-[14px] text-muted">{error}</p></Card>
  if (!feed) return <div className="h-40 animate-pulse rounded-[28px] bg-surface" />

  const seen = readSeen()
  const mine = groups.find((g) => g.mine)
  const others = groups
    .filter((g) => !g.mine)
    .map((g) => ({ g, unseen: visible(g).some((p) => !seen[p.id]), locked: g.photos.some((p) => p.locked) }))
    .sort((a, b) => Number(b.unseen) - Number(a.unseen) || Number(a.locked) - Number(b.locked))
  const lockedPeople = others.filter((o) => o.locked).map((o) => o.g.nickname)
  const viewable = others.filter((o) => visible(o.g).length > 0).map((o) => o.g)
  const allSeen = feed.posted_today && others.length > 0 && others.every((o) => !o.unseen && !o.locked)
  const reactions = mine?.photos.find((p) => p.day === feed.today)?.reactors ?? []

  const openGroup = (g: Group) => {
    const list = g.mine ? [g] : viewable
    setOpen({ groups: list, start: Math.max(0, list.indexOf(g)) })
  }

  return (
    <section className="animate-fade-up overflow-hidden rounded-[28px] bg-surface ring-1 ring-black/[0.05]">
      <div className="flex items-baseline justify-between gap-3 px-5 pt-5">
        <h2 className="text-[19px] font-extrabold text-ink">Fotos del día</h2>
        <p className="text-[12px] font-semibold text-muted">Solo hoy y ayer</p>
      </div>

      <div className="flex gap-3.5 overflow-x-auto px-5 pb-2 pt-3 [scrollbar-width:none]">
        <button onClick={() => (mine && feed.posted_today ? openGroup(mine) : setSharing(true))} className="w-[72px] shrink-0 text-center">
          <span className={`relative mx-auto block h-[72px] w-[72px] rounded-full ${feed.posted_today ? 'bg-black/10 p-[3px]' : 'border-2 border-dashed border-lavender/60 p-[1px]'}`}>
            <span className="block h-full w-full rounded-full bg-surface p-[2px]">
              <Avatar name={myName} path={myAvatar} size={feed.posted_today ? 60 : 62} />
            </span>
            {!feed.posted_today && (
              <span className="absolute -bottom-0.5 -right-0.5 grid h-6 w-6 place-items-center rounded-full bg-[#3b82f6] text-white ring-[3px] ring-surface">
                <Plus size={14} strokeWidth={3} />
              </span>
            )}
            {feed.posted_today && reactions.length > 0 && (
              <span className="absolute -bottom-1 -right-1 rounded-full bg-surface px-1.5 py-0.5 text-[12px] font-bold text-ink shadow">
                {reactions[0].emoji}
                {reactions.length > 1 ? reactions.length : ''}
              </span>
            )}
          </span>
          <span className="mt-1.5 block truncate text-[12px] font-semibold text-ink">{feed.posted_today ? 'Tú' : 'Tu foto'}</span>
        </button>

        {others.map(({ g, unseen, locked }) => (
          <button
            key={g.owner}
            onClick={() => {
              if (visible(g).length) openGroup(g)
              else {
                toast({ emoji: '🔒', message: `Sube tu foto de hoy para ver la de ${g.nickname}` })
                setSharing(true)
              }
            }}
            className="w-[72px] shrink-0 text-center"
          >
            <span
              className={`relative mx-auto block h-[72px] w-[72px] rounded-full p-[3px] ${
                unseen ? 'bg-gradient-to-tr from-[#fbbf24] via-[#f43f5e] to-[#a855f7]' : locked ? 'bg-gradient-to-tr from-[#2b2350] to-[#6d4ad6]' : 'bg-black/10'
              }`}
            >
              <span className="block h-full w-full rounded-full bg-surface p-[2px]">
                <Avatar name={g.nickname} path={g.avatar} size={60} className={locked && !visible(g).length ? 'opacity-60' : ''} />
              </span>
              {locked && (
                <span className="absolute -bottom-0.5 -right-0.5 grid h-6 w-6 place-items-center rounded-full bg-[#2b2350] text-white ring-[3px] ring-surface">
                  <Lock size={12} />
                </span>
              )}
            </span>
            <span className="mt-1.5 block truncate text-[12px] font-semibold text-ink">{g.nickname}</span>
          </button>
        ))}
        {others.length === 0 && <p className="self-center pl-1 text-[13px] leading-snug text-muted">Aún nadie de tu liga ha subido foto. ¡Sé el primero!</p>}
      </div>

      {!feed.posted_today ? (
        <button
          onClick={() => setSharing(true)}
          className="mx-5 mb-5 mt-2 block w-[calc(100%-2.5rem)] rounded-2xl bg-gradient-to-r from-[#ff7a59] via-[#f43f8e] to-[#a855f7] px-4 py-3 text-left text-white shadow-[0_12px_26px_-14px_rgba(244,63,142,0.8)]"
        >
          <span className="block text-[15px] font-extrabold">📸 Sube tu foto de hoy</span>
          <span className="block text-[13px] leading-snug text-white/90">
            {lockedPeople.length > 0
              ? `${lockedPeople.slice(0, 3).join(', ')}${lockedPeople.length > 3 ? ' y más' : ''} ya ${lockedPeople.length === 1 ? 'ha subido la suya' : 'han subido la suya'}. Para verlas, sube la tuya.`
              : 'Las fotos de hoy de tu liga solo se ven si subes la tuya.'}
          </span>
        </button>
      ) : (
        <div className="px-5 pb-5 pt-1">
          {reactions.length > 0 && (
            <p className="text-[13px] text-ink">
              <b>{reactions.slice(0, 2).map((r) => r.nickname).join(' y ')}</b>
              {reactions.length > 2 ? ` y ${reactions.length - 2} más` : ''} {reactions.length === 1 ? 'ha reaccionado' : 'han reaccionado'} a tu foto{' '}
              {reactions.map((r) => r.emoji).slice(0, 5).join('')}
            </p>
          )}
          {allSeen && <p className="mt-1 text-[13px] font-semibold text-mint-dark">✓ Has visto todo lo de hoy. Ya está: a vivir 🌿</p>}
          {!allSeen && reactions.length === 0 && others.length > 0 && <p className="text-[13px] text-muted">Toca una foto para verla. Mantén pulsado para pausar.</p>}
        </div>
      )}

      <ShareSheet
        open={sharing}
        today={today}
        onClose={() => setSharing(false)}
        onShared={() => {
          setSharing(false)
          load()
          onPosted?.()
        }}
      />
      {open && (
        <StoryViewer
          groups={open.groups}
          start={open.start}
          urls={urls}
          onClose={() => {
            setOpen(null)
            setSeenTick((t) => t + 1)
            load()
          }}
          onDeleted={() => {
            setOpen(null)
            load()
            onPosted?.()
          }}
        />
      )}
    </section>
  )
}

function whenLabel(p: DayPhoto, today: string) {
  const time = new Date(p.created_at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
  return p.day === today ? `hoy, ${time}` : `ayer, ${time}`
}

type Burst = { id: number; emoji: string; x: number }

/** Visor a pantalla completa: toca a los lados, mantén para pausar, desliza para cambiar de persona. */
function StoryViewer({ groups, start, urls, onClose, onDeleted }: { groups: Group[]; start: number; urls: Record<string, string>; onClose: () => void; onDeleted: () => void }) {
  const { today } = useApp()
  const toast = useToast()
  const confirm = useConfirm()
  const box = useRef<HTMLDivElement>(null)
  const [g, setG] = useState(start)
  const [i, setI] = useState(() => {
    // Empieza por la primera que no hayas visto.
    const seen = readSeen()
    const k = visible(groups[start]).findIndex((p) => !seen[p.id])
    return k < 0 ? 0 : k
  })
  const [held, setHeld] = useState(false)
  const [end, setEnd] = useState(false)
  const [local, setLocal] = useState<Record<string, { mine: string | null; counts: Record<string, number> }>>({})
  const [bursts, setBursts] = useState<Burst[]>([])
  const press = useRef<{ x: number; y: number; t: number; timer: number } | null>(null)

  const group = groups[g]
  const list = visible(group)
  const photo = list[Math.min(i, list.length - 1)]
  const url = photo?.path ? urls[photo.path] : undefined
  const state = photo ? (local[photo.id] ?? { mine: photo.my_reaction, counts: photo.reactions }) : null
  const paused = held || !!photo?.mine

  useEffect(() => {
    if (photo) markSeen(photo.id)
  }, [photo])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  // Tu propia foto: al terminar se cierra. Las de los demás: pantalla de «ya estás al día».
  const finish = useCallback(() => (groups.every((x) => x.mine) ? onClose() : setEnd(true)), [groups, onClose])

  const next = useCallback(() => {
    if (i + 1 < list.length) setI(i + 1)
    else if (g + 1 < groups.length) {
      setG(g + 1)
      setI(0)
    } else finish()
  }, [i, g, list.length, groups.length, finish])

  const prev = useCallback(() => {
    if (i > 0) setI(i - 1)
    else if (g > 0) {
      setG(g - 1)
      setI(visible(groups[g - 1]).length - 1)
    }
  }, [i, g, groups])

  const nextGroup = () => {
    if (g + 1 < groups.length) {
      setG(g + 1)
      setI(0)
    } else finish()
  }
  const prevGroup = () => {
    if (g === 0) return
    setG(g - 1)
    setI(0)
  }

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') prev()
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [next, prev, onClose])

  const react = async (e: string, btn: HTMLElement) => {
    if (!photo || !state) return
    const nextMine = state.mine === e ? null : e
    const counts = { ...state.counts }
    if (state.mine) counts[state.mine] = Math.max(0, (counts[state.mine] ?? 1) - 1)
    if (nextMine) {
      counts[nextMine] = (counts[nextMine] ?? 0) + 1
      const r = btn.getBoundingClientRect()
      const x = r.left + r.width / 2 - (box.current?.getBoundingClientRect().left ?? 0)
      const id = Date.now() + Math.random()
      setBursts((b) => [...b, { id, emoji: e, x }])
      window.setTimeout(() => setBursts((b) => b.filter((z) => z.id !== id)), 1100)
    }
    setLocal((l) => ({ ...l, [photo.id]: { mine: nextMine, counts } }))
    try {
      await reactPhoto(photo.id, nextMine)
    } catch (err) {
      toast({ emoji: '⚠️', message: errorText(err) })
    }
  }

  const remove = async () => {
    if (!photo) return
    if (!(await confirm({ title: '¿Quitar tu foto?', message: 'Dejará de verse en tus ligas.', confirmLabel: 'Quitar', danger: true }))) return
    try {
      await deleteDayPhoto(photo.id)
      onDeleted()
    } catch (err) {
      toast({ emoji: '⚠️', message: errorText(err) })
    }
  }

  const onDown = (e: React.PointerEvent) => {
    const timer = window.setTimeout(() => setHeld(true), 200)
    press.current = { x: e.clientX, y: e.clientY, t: Date.now(), timer }
  }
  const onUp = (e: React.PointerEvent) => {
    const p = press.current
    press.current = null
    if (!p) return
    window.clearTimeout(p.timer)
    const wasHeld = Date.now() - p.t > 250
    setHeld(false)
    const dx = e.clientX - p.x
    const dy = e.clientY - p.y
    if (dy > 90 && Math.abs(dy) > Math.abs(dx)) return onClose()
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) return dx < 0 ? nextGroup() : prevGroup()
    if (wasHeld) return
    const rect = e.currentTarget.getBoundingClientRect()
    if (e.clientX - rect.left < rect.width * 0.33) prev()
    else next()
  }
  const onCancel = () => {
    if (press.current) window.clearTimeout(press.current.timer)
    press.current = null
    setHeld(false)
  }

  if (!photo && !end) return null

  return createPortal(
    <div className="fixed inset-0 z-[70] flex animate-fade-in justify-center bg-black" role="dialog" aria-modal="true" aria-label="Fotos del día">
      <div ref={box} className="relative flex h-full w-full max-w-[460px] select-none flex-col overflow-hidden bg-black text-white">
        {end ? (
          <div className="flex flex-1 flex-col items-center justify-center bg-gradient-to-br from-[#064e3b] via-[#047857] to-[#10b981] px-8 text-center">
            <p className="text-[64px] leading-none">🌿</p>
            <p className="mt-5 text-[30px] font-extrabold leading-tight">Ya estás al día</p>
            <p className="mt-3 text-[16px] leading-relaxed text-white/90">Has visto todas las fotos de tu liga. Aquí no hay nada más que ver, y es a propósito.</p>
            <p className="mt-2 text-[16px] font-semibold leading-relaxed text-white">Ahora suelta el móvil y ve a por tu día.</p>
            <button onClick={onClose} className="mt-8 h-12 w-full max-w-[260px] rounded-2xl bg-white text-[16px] font-extrabold text-[#047857]">
              Cerrar
            </button>
          </div>
        ) : (
          <>
            <div key={`${g}-${photo!.id}`} className="absolute inset-0 animate-fade-in touch-none" onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={onCancel}>
              {url && (
                <>
                  <img src={url} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl" draggable={false} />
                  <img src={url} alt={`Foto de ${group.nickname}`} className="absolute inset-0 h-full w-full object-contain" draggable={false} />
                </>
              )}
            </div>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-black/60 to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/75 to-transparent" />

            <div className="relative px-3 pt-[max(10px,env(safe-area-inset-top))]">
              <div className="flex gap-1">
                {list.map((p, k) => (
                  <span key={p.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                    {k < i && <span className="block h-full w-full bg-white" />}
                    {k === i && (
                      <span
                        key={`${g}-${i}`}
                        className={`block h-full bg-white ${photo!.mine ? 'w-full' : 'animate-story'}`}
                        style={{ animationPlayState: paused ? 'paused' : 'running' }}
                        onAnimationEnd={next}
                      />
                    )}
                  </span>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2.5">
                <Avatar name={group.nickname} path={group.avatar} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-bold leading-tight">{group.mine ? 'Tu foto' : group.nickname}</p>
                  <p className="text-[12px] text-white/75">{whenLabel(photo!, today)}</p>
                </div>
                {group.mine && (
                  <button onClick={remove} aria-label="Quitar foto" className="grid h-10 w-10 place-items-center rounded-full bg-white/15 backdrop-blur">
                    <Trash2 size={18} />
                  </button>
                )}
                <button onClick={onClose} aria-label="Cerrar" className="grid h-10 w-10 place-items-center rounded-full bg-white/15 backdrop-blur">
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="flex-1" />

            {bursts.map((b) => (
              <span key={b.id} className="pointer-events-none absolute bottom-24 animate-float-up text-[44px]" style={{ left: b.x - 22 }}>
                {b.emoji}
              </span>
            ))}

            <div className="relative px-4 pb-[max(16px,env(safe-area-inset-bottom))]">
              {photo!.caption && <p className="mb-3 text-center text-[17px] font-semibold leading-snug drop-shadow">{photo!.caption}</p>}
              {group.mine ? (
                <MyReactions photo={photo!} />
              ) : (
                <div className="flex justify-center gap-2">
                  {REACTIONS.map((e) => (
                    <button
                      key={e}
                      onClick={(ev) => react(e, ev.currentTarget)}
                      aria-label={`Reaccionar con ${e}`}
                      aria-pressed={state!.mine === e}
                      className={`grid h-12 w-12 place-items-center rounded-full text-[24px] backdrop-blur transition active:scale-90 ${state!.mine === e ? 'scale-110 bg-white/35 ring-2 ring-white' : 'bg-white/15'}`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  )
}

/** En tu foto: quién ha reaccionado y con qué. */
function MyReactions({ photo }: { photo: DayPhoto }) {
  const list = photo.reactors ?? []
  if (!list.length) return <p className="text-center text-[14px] text-white/80">Aún nadie ha reaccionado.</p>
  return (
    <div className="max-h-[38vh] overflow-y-auto rounded-2xl bg-black/40 p-2 backdrop-blur">
      <p className="px-2 pb-1 pt-1 text-[12px] font-bold uppercase tracking-wide text-white/70">Reacciones · {list.length}</p>
      <ul>
        {list.map((r, k) => (
          <li key={k} className="flex items-center gap-3 px-2 py-1.5">
            <Avatar name={r.nickname} path={r.avatar} size={32} />
            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{r.nickname}</span>
            <span className="text-[24px]">{r.emoji}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ShareSheet({ open, today, onClose, onShared }: { open: boolean; today: string; onClose: () => void; onShared: () => void }) {
  const { data } = useApp()
  const cloud = useCloud()
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [blob, setBlob] = useState<Blob | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [caption, setCaption] = useState('')
  const [busy, setBusy] = useState(false)
  const diary = data.journal[today]?.photos ?? []
  const m = missionFor(today)
  const missionDone = data.missions[today] === m.id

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
      {!caption && missionDone && (
        <button onClick={() => setCaption(`${m.emoji} Misión cumplida: ${m.title.charAt(0).toLowerCase()}${m.title.slice(1)}`.slice(0, 120))} className="mt-2 rounded-full bg-mint-soft px-3 py-1.5 text-[12px] font-bold text-mint-dark">
          + Es la prueba de mi misión de hoy
        </button>
      )}
      <p className="mt-2 text-[12px] text-muted">Solo la ve la gente de tus ligas, y solo hoy y mañana. Puedes cambiarla o quitarla cuando quieras.</p>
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
