import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Dices,
  Flame,
  Heart,
  ImageOff,
  ImagePlus,
  Images,
  Loader2,
  PenLine,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import { Card, PageTitle } from '../../components/Card'
import { MoodPicker } from '../../components/MoodPicker'
import { Button, inputCls, Modal, Segmented, useConfirm, useToast } from '../../components/ui'
import { MOODS } from '../../lib/areas'
import { addDays, addMonths, daysInMonth, dow, formatDay, formatMonth, fromKey, monthOf, WEEKDAY_LETTERS } from '../../lib/date'
import { daySummary, hasEntry, hasWriting, memories, searchJournal, writingStreak, writtenDays, type DaySummary } from '../../lib/daylog'
import { MAX_PHOTOS } from '../../lib/logic'
import { compressImage, deletePhoto, newPhotoId, savePhoto, usePhoto } from '../../lib/photos'
import type { DateKey } from '../../lib/types'
import { useApp } from '../../state/AppContext'
import { fmtMin } from '../dopamine/DopamineView'

const PROMPTS = [
  '¿Qué ha sido lo mejor de hoy?',
  '¿Qué has aprendido hoy?',
  '¿Qué te ha hecho sonreír?',
  '¿Cómo te has sentido y por qué?',
  '¿Qué harías distinto mañana?',
  '¿De qué estás orgulloso hoy?',
  '¿Con quién has pasado el día?',
  '¿Qué has hecho hoy en vez de mirar el móvil?',
  '¿Qué te ha costado hoy y cómo lo has llevado?',
  '¿Qué momento de hoy quieres recordar dentro de un año?',
  '¿Qué te preocupa ahora mismo? Escríbelo y suéltalo.',
  '¿Qué ha hecho alguien hoy por ti (o tú por alguien)?',
  'Cuéntale a tu yo del futuro cómo fue tu día…',
]

type DiaryTab = 'write' | 'story' | 'photos'
type Viewer = { photos: string[]; index: number; day?: DateKey; editable?: boolean } | null

export function DiaryView() {
  const { today } = useApp()
  const [tab, setTab] = useState<DiaryTab>('write')
  const [day, setDay] = useState<DateKey>(today)
  const [detail, setDetail] = useState<DateKey | null>(null)

  const openToEdit = (d: DateKey) => {
    setDetail(null)
    setDay(d)
    setTab('write')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      <PageTitle title="Diario" subtitle="Tu vida, día a día. Para recordarla siempre." />
      <DiaryStats />
      <div className="mb-4 max-w-md">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'write', label: <><PenLine size={15} /> Escribir</> },
            { value: 'story', label: <><BookOpen size={15} /> Tu historia</> },
            { value: 'photos', label: <><Images size={15} /> Fotos</> },
          ]}
        />
      </div>
      {tab === 'write' && <DayEditor day={day} setDay={setDay} onOpenDay={setDetail} />}
      {tab === 'story' && <StoryTab onOpen={setDetail} />}
      {tab === 'photos' && <PhotoGrid onOpenDay={setDetail} />}
      <DayDetailSheet day={detail} onClose={() => setDetail(null)} onEdit={openToEdit} />
    </>
  )
}

/** Racha de escritura, días escritos y fotos guardadas. */
function DiaryStats() {
  const { data, today } = useApp()
  const streak = writingStreak(data, today)
  const written = writtenDays(data, today).length
  const photos = Object.values(data.journal).reduce((n, j) => n + j.photos.length, 0)
  const items = [
    { icon: <Flame size={15} className={streak ? 'text-orange-400' : 'text-muted'} fill={streak ? 'currentColor' : 'none'} />, value: streak, label: streak === 1 ? 'día seguido' : 'días seguidos' },
    { icon: <PenLine size={15} className="text-lavender" />, value: written, label: written === 1 ? 'día escrito' : 'días escritos' },
    { icon: <Images size={15} className="text-lavender" />, value: photos, label: photos === 1 ? 'foto' : 'fotos' },
  ]
  return (
    <div className="mb-4 grid grid-cols-3 gap-2">
      {items.map((it) => (
        <div key={it.label} className="animate-fade-up rounded-2xl border border-black/[0.03] bg-surface px-3 py-2.5 shadow-[0_1px_2px_rgba(39,39,42,0.04)]">
          <p className="flex items-center gap-1.5 text-[20px] font-extrabold leading-none tabular-nums text-ink">
            {it.icon}
            {it.value}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-muted">{it.label}</p>
        </div>
      ))}
    </div>
  )
}

/* ---------- Escribir ---------- */

type Patch = { note?: string; gratitude?: string[]; title?: string }

function DayEditor({ day, setDay, onOpenDay }: { day: DateKey; setDay: (d: DateKey) => void; onOpenDay: (d: DateKey) => void }) {
  const { data, today, actions } = useApp()
  const entry = data.journal[day]
  const [title, setTitle] = useState(entry?.title ?? '')
  const [note, setNote] = useState(entry?.note ?? '')
  const [gratitude, setGratitude] = useState(entry?.gratitude ?? ['', '', ''])
  const [promptIdx, setPromptIdx] = useState(() => fromKey(day).getDate() % PROMPTS.length)
  const [saved, setSaved] = useState(true)
  const noteRef = useRef<HTMLTextAreaElement>(null)
  const timer = useRef<number>(undefined)
  const mems = day === today ? memories(data, today) : []
  const prompt = PROMPTS[promptIdx]
  const words = note.trim() ? note.trim().split(/\s+/).length : 0

  // Al cambiar de día, carga lo escrito.
  useEffect(() => {
    setTitle(data.journal[day]?.title ?? '')
    setNote(data.journal[day]?.note ?? '')
    setGratitude(data.journal[day]?.gratitude ?? ['', '', ''])
    setPromptIdx(fromKey(day).getDate() % PROMPTS.length)
  }, [day]) // eslint-disable-line react-hooks/exhaustive-deps

  // Guardado automático mientras escribes (sin guardar en cada tecla). Si cambias de día, se guarda antes.
  const pending = useRef<{ day: DateKey; patch: Patch } | null>(null)
  const flush = () => {
    window.clearTimeout(timer.current)
    if (pending.current) actions.setJournal(pending.current.day, pending.current.patch)
    pending.current = null
    setSaved(true)
  }
  const schedule = (patch: Patch) => {
    window.clearTimeout(timer.current)
    pending.current = { day, patch: { ...pending.current?.patch, ...patch } }
    setSaved(false)
    timer.current = window.setTimeout(flush, 500)
  }
  useEffect(() => flush, [day]) // eslint-disable-line react-hooks/exhaustive-deps

  const go = (n: number) => {
    const next = addDays(day, n)
    if (next <= today) setDay(next)
  }

  const answerPrompt = () => {
    const next = note.trim() ? `${note.replace(/\s+$/, '')}\n\n${prompt}\n` : `${prompt}\n`
    setNote(next)
    schedule({ note: next })
    requestAnimationFrame(() => {
      const el = noteRef.current
      if (!el) return
      el.focus()
      el.setSelectionRange(next.length, next.length)
    })
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr] lg:items-start">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <button onClick={() => go(-1)} aria-label="Día anterior" className="grid h-10 w-10 place-items-center rounded-full bg-surface text-ink shadow-sm transition hover:bg-lilac/60">
            <ChevronLeft size={18} />
          </button>
          <div className="text-center">
            <p className="text-[17px] font-extrabold text-ink">{formatDay(day, today)}</p>
            {day !== today ? (
              <button onClick={() => setDay(today)} className="text-[12px] font-semibold text-lavender-dark">
                Volver a hoy
              </button>
            ) : (
              <p className="text-[12px] text-muted">{fromKey(day).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            )}
          </div>
          <button onClick={() => go(1)} disabled={day >= today} aria-label="Día siguiente" className="grid h-10 w-10 place-items-center rounded-full bg-surface text-ink shadow-sm transition hover:bg-lilac/60 disabled:opacity-30">
            <ChevronRight size={18} />
          </button>
        </div>

        <Card>
          <DayPhotos day={day} photos={entry?.photos ?? []} />

          <input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              schedule({ title: e.target.value })
            }}
            onBlur={flush}
            maxLength={80}
            placeholder="Ponle un titular a tu día…"
            aria-label="Titular del día"
            className="mt-5 w-full bg-transparent text-[22px] font-extrabold leading-tight tracking-tight text-ink outline-none placeholder:text-muted/50"
          />

          <p className="mt-4 text-[13px] font-bold text-ink">¿Cómo te has sentido?</p>
          <div className="mt-2">
            <MoodPicker value={entry?.mood} onChange={(m) => actions.setMood(m, day)} />
          </div>

          <div className="mt-5 flex items-center gap-2 rounded-2xl bg-lilac/50 py-1.5 pl-3 pr-1.5">
            <button onClick={answerPrompt} className="min-w-0 flex-1 text-left text-[13px] font-semibold text-lavender-dark" title="Escribir sobre esta pregunta">
              💡 {prompt}
            </button>
            <button onClick={() => setPromptIdx((promptIdx + 1) % PROMPTS.length)} aria-label="Otra pregunta" className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-lavender-dark transition hover:bg-surface">
              <RefreshCw size={15} />
            </button>
          </div>
          <textarea
            ref={noteRef}
            value={note}
            onChange={(e) => {
              setNote(e.target.value)
              schedule({ note: e.target.value })
            }}
            onBlur={flush}
            placeholder="Escribe aquí cómo fue tu día. Nadie más lo va a leer."
            rows={8}
            maxLength={5000}
            className={`${inputCls} mt-2 min-h-[200px] resize-y text-[15px] leading-relaxed`}
          />
          <p className="mt-1.5 flex justify-between text-[11px] text-muted">
            <span>{words > 0 ? `${words} ${words === 1 ? 'palabra' : 'palabras'}` : ''}</span>
            <span>{saved ? 'Guardado ✓' : 'Guardando…'}</span>
          </p>

          <p className="mt-4 flex items-center gap-1.5 text-[13px] font-bold text-ink">
            <Heart size={14} className="text-rose-400" fill="currentColor" /> Hoy agradezco…
          </p>
          <div className="mt-2 space-y-2">
            {[0, 1, 2].map((i) => (
              <input
                key={i}
                value={gratitude[i] ?? ''}
                onChange={(e) => {
                  const next = [...gratitude]
                  next[i] = e.target.value
                  setGratitude(next)
                  schedule({ gratitude: next })
                }}
                onBlur={flush}
                maxLength={120}
                placeholder={['Algo que te ha pasado', 'Alguien de tu vida', 'Algo pequeño de hoy'][i]}
                className={inputCls}
              />
            ))}
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        {mems.map((m) => (
          <MemoryCard key={m.day} day={m.day} label={m.label} onOpen={() => onOpenDay(m.day)} />
        ))}
        <DaySummaryCard s={daySummary(data, day)} />
      </div>
    </div>
  )
}

/** La foto existe en el diario pero no está en este dispositivo ni se pudo traer de la nube. */
function PhotoMissing({ small }: { small?: boolean }) {
  return (
    <div className={`flex h-full w-full flex-col items-center justify-center gap-1.5 text-center text-muted ${small ? '' : 'px-6'}`}>
      <ImageOff size={small ? 18 : 26} />
      {!small && (
        <>
          <p className="text-[13px] font-semibold">Foto no disponible en este dispositivo</p>
          <p className="text-[11px]">Se ve en el dispositivo donde la hiciste. Con cuenta, se sincroniza sola.</p>
        </>
      )}
    </div>
  )
}

/** Una foto (o su estado: cargando / no disponible) que llena su contenedor. */
function Photo({ id, className = '', small }: { id: string; className?: string; small?: boolean }) {
  const url = usePhoto(id)
  if (url) return <img src={url} alt="" loading="lazy" className={`h-full w-full object-cover ${className}`} />
  if (url === null) return <PhotoMissing small={small} />
  return (
    <div className="grid h-full w-full place-items-center">
      <Loader2 className="animate-spin text-muted" size={small ? 16 : 22} />
    </div>
  )
}

/** Fotos del día: portada grande, miniaturas y añadir (hasta 6). */
function DayPhotos({ day, photos }: { day: DateKey; photos: string[] }) {
  const { actions } = useApp()
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [viewer, setViewer] = useState<Viewer>(null)
  const free = MAX_PHOTOS - photos.length

  const pick = async (files: File[]) => {
    const list = files.slice(0, free)
    if (!list.length) return
    setBusy(true)
    let ok = 0
    for (const f of list) {
      try {
        const blob = await compressImage(f)
        const id = newPhotoId(day)
        await savePhoto(id, blob)
        actions.addPhoto(day, id)
        ok++
      } catch {
        /* se avisa abajo */
      }
    }
    setBusy(false)
    if (ok === list.length) toast({ emoji: '📸', message: ok === 1 ? 'Foto guardada en tu diario' : `${ok} fotos guardadas en tu diario` })
    else toast({ emoji: '⚠️', message: ok ? `Se guardaron ${ok} de ${list.length} fotos` : 'No se pudo usar esa foto. Prueba con otra.' })
    if (files.length > list.length) toast({ emoji: '📸', message: `Máximo ${MAX_PHOTOS} fotos por día` })
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          if (files.length) void pick(files)
          e.target.value = ''
        }}
      />
      {photos.length === 0 ? (
        <button
          onClick={() => input.current?.click()}
          disabled={busy}
          className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-lavender/35 bg-lilac/25 text-lavender-dark transition hover:border-lavender/70 hover:bg-lilac/50"
        >
          {busy ? <Loader2 className="animate-spin" /> : <ImagePlus size={30} strokeWidth={1.6} />}
          <span className="text-[14px] font-bold">{busy ? 'Guardando…' : 'Añade las fotos de tu día'}</span>
          <span className="text-[12px] text-muted">Hasta {MAX_PHOTOS} momentos que quieras recordar</span>
        </button>
      ) : (
        <div>
          <button onClick={() => setViewer({ photos, index: 0, day, editable: true })} className="block aspect-[4/3] w-full overflow-hidden rounded-[22px] bg-cream" aria-label="Ver foto de portada">
            <Photo id={photos[0]} />
          </button>
          <div className="mt-2 grid grid-cols-6 gap-1.5">
            {photos.slice(1).map((p, i) => (
              <button key={p} onClick={() => setViewer({ photos, index: i + 1, day, editable: true })} className="aspect-square overflow-hidden rounded-xl bg-cream" aria-label={`Ver foto ${i + 2}`}>
                <Photo id={p} small />
              </button>
            ))}
            {free > 0 && (
              <button
                onClick={() => input.current?.click()}
                disabled={busy}
                aria-label="Añadir fotos"
                className="grid aspect-square place-items-center rounded-xl border-2 border-dashed border-lavender/35 bg-lilac/25 text-lavender-dark transition hover:border-lavender/70"
              >
                {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={18} />}
              </button>
            )}
          </div>
        </div>
      )}
      <PhotoViewer viewer={viewer} onClose={() => setViewer(null)} />
    </>
  )
}

/** Visor a pantalla completa: deslizar, poner de portada y borrar. */
function PhotoViewer({ viewer, onClose, onOpenDay }: { viewer: Viewer; onClose: () => void; onOpenDay?: (d: DateKey) => void }) {
  const { data, today, actions } = useApp()
  const confirm = useConfirm()
  const [index, setIndex] = useState(0)
  const touch = useRef<number | null>(null)
  // En modo editable las fotos salen del diario, así reflejan portada y borrados al momento.
  const photos = viewer?.editable && viewer.day ? (data.journal[viewer.day]?.photos ?? []) : (viewer?.photos ?? [])

  useEffect(() => {
    if (viewer) setIndex(viewer.index)
  }, [viewer])
  useEffect(() => {
    if (viewer && !photos.length) onClose()
    else if (index >= photos.length && photos.length) setIndex(photos.length - 1)
  }, [photos.length]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!viewer) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(photos.length - 1, i + 1))
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [viewer, photos.length, onClose])

  if (!viewer || !photos.length) return null
  const i = Math.min(index, photos.length - 1)
  const id = photos[i]
  const day = viewer.day ?? id.slice(0, 10)
  const title = data.journal[day]?.title

  const remove = async () => {
    if (!(await confirm({ title: '¿Borrar esta foto?', message: 'Se borrará de tu diario en todos tus dispositivos.', confirmLabel: 'Borrar', danger: true }))) return
    actions.removePhoto(day, id)
    void deletePhoto(id)
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex animate-fade-in flex-col bg-black text-white"
      onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touch.current === null) return
        const dx = e.changedTouches[0].clientX - touch.current
        if (dx < -50) setIndex(Math.min(photos.length - 1, i + 1))
        if (dx > 50) setIndex(Math.max(0, i - 1))
        touch.current = null
      }}
    >
      <div className="flex items-center justify-between gap-3 px-4 pb-2 pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold">{title || formatDay(day, today)}</p>
          <p className="text-[12px] text-white/60">
            {title ? formatDay(day, today) : ''}
            {title && photos.length > 1 ? ' · ' : ''}
            {photos.length > 1 ? `${i + 1} de ${photos.length}` : ''}
          </p>
        </div>
        <button onClick={onClose} aria-label="Cerrar visor" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10">
          <X size={20} />
        </button>
      </div>
      <div className="relative flex min-h-0 flex-1 items-center justify-center">
        <ViewerImage id={id} />
        {i > 0 && (
          <button onClick={() => setIndex(i - 1)} aria-label="Foto anterior" className="absolute left-3 grid h-10 w-10 place-items-center rounded-full bg-white/15 backdrop-blur">
            <ChevronLeft size={20} />
          </button>
        )}
        {i < photos.length - 1 && (
          <button onClick={() => setIndex(i + 1)} aria-label="Foto siguiente" className="absolute right-3 grid h-10 w-10 place-items-center rounded-full bg-white/15 backdrop-blur">
            <ChevronRight size={20} />
          </button>
        )}
      </div>
      <div className="flex justify-center gap-2 px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-3">
        {viewer.editable && i > 0 && (
          <button onClick={() => actions.setCover(day, id)} className="flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2.5 text-[13px] font-semibold">
            <Star size={15} /> Poner de portada
          </button>
        )}
        {viewer.editable && (
          <button onClick={remove} className="flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2.5 text-[13px] font-semibold">
            <Trash2 size={15} /> Borrar
          </button>
        )}
        {onOpenDay && (
          <button
            onClick={() => {
              onClose()
              onOpenDay(day)
            }}
            className="flex items-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[13px] font-bold text-black"
          >
            <BookOpen size={15} /> Ver ese día
          </button>
        )}
      </div>
    </div>,
    document.body,
  )
}

function ViewerImage({ id }: { id: string }) {
  const url = usePhoto(id)
  if (url) return <img src={url} alt="" className="max-h-full max-w-full object-contain" />
  if (url === null) return <p className="px-8 text-center text-[14px] text-white/70">Foto no disponible en este dispositivo</p>
  return <Loader2 className="animate-spin text-white/60" />
}

function DaySummaryCard({ s }: { s: DaySummary }) {
  const facts = [
    s.social !== undefined && `📱 ${s.social === 0 ? 'Nada de redes' : `${fmtMin(s.social)} en redes`}`,
    s.urges > 0 && `🧠 ${s.urges} ${s.urges === 1 ? 'impulso vencido' : 'impulsos vencidos'}`,
    s.noSpend && '🧘 Sin gastos',
  ].filter(Boolean) as string[]
  const empty = s.habitsDue === 0 && s.tasksDone.length === 0 && facts.length === 0
  return (
    <Card eyebrow="TU DÍA EN DATOS" title="Lo que hiciste">
      {s.habitsDue > 0 && (
        <div>
          <p className="mb-2 text-[12px] font-bold text-muted">
            HÁBITOS · {s.habitsDone.length}/{s.habitsDue}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {s.habitsDone.map((h) => (
              <span key={h.id} className="rounded-full bg-mint-soft px-2.5 py-1 text-[12px] font-semibold text-mint-dark">
                {h.emoji} {h.name}
              </span>
            ))}
            {s.habitsMissed.map((h) => (
              <span key={h.id} className="rounded-full bg-cream px-2.5 py-1 text-[12px] font-medium text-muted line-through decoration-muted/40">
                {h.emoji} {h.name}
              </span>
            ))}
          </div>
        </div>
      )}
      {s.tasksDone.length > 0 && (
        <div className="mt-4">
          <p className="mb-1.5 text-[12px] font-bold text-muted">TAREAS HECHAS · {s.tasksDone.length}</p>
          <ul className="space-y-1">
            {s.tasksDone.map((t, i) => (
              <li key={i} className="flex gap-2 text-[14px] text-ink">
                <span className="text-mint-dark">✓</span> {t}
              </li>
            ))}
          </ul>
        </div>
      )}
      {facts.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {facts.map((f) => (
            <span key={f} className="rounded-full bg-cream px-2.5 py-1 text-[12px] font-semibold text-ink/80">
              {f}
            </span>
          ))}
        </div>
      )}
      {empty && <p className="text-[13px] text-muted">Aún no hay nada registrado este día.</p>}
    </Card>
  )
}

function MemoryCard({ day, label, onOpen }: { day: DateKey; label: string; onOpen: () => void }) {
  const { data } = useApp()
  const j = data.journal[day]
  return (
    <button onClick={onOpen} className="block w-full animate-fade-up overflow-hidden rounded-[28px] bg-gradient-to-br from-lilac to-surface text-left ring-1 ring-lavender/20 transition hover:ring-lavender/50">
      {j?.photos[0] && (
        <div className="aspect-[16/9] w-full">
          <Photo id={j.photos[0]} />
        </div>
      )}
      <div className="p-4">
        <p className="text-[11px] font-bold tracking-[0.16em] text-lavender">✨ {label.toUpperCase()}</p>
        {j?.title && <p className="mt-1 text-[16px] font-extrabold leading-snug text-ink">{j.title}</p>}
        {(j?.note || !j?.title) && <p className="mt-1 line-clamp-3 text-[14px] leading-relaxed text-ink/85">{j?.note || 'Un día que guardaste con una foto.'}</p>}
      </div>
    </button>
  )
}

/* ---------- Tu historia: calendario, búsqueda y días ---------- */

function StoryTab({ onOpen }: { onOpen: (d: DateKey) => void }) {
  const { data, today } = useApp()
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(20)
  const entryDays = useMemo(
    () =>
      Object.keys(data.journal)
        .filter((d) => d <= today && hasEntry(data.journal[d]))
        .sort((a, b) => (a < b ? 1 : -1)),
    [data.journal, today],
  )
  const results = query.trim() ? searchJournal(data, query, today) : null
  const list = results ?? entryDays

  const random = () => {
    const pool = entryDays.filter((d) => d !== today && (hasWriting(data.journal[d]) || data.journal[d].photos.length > 0))
    const from = pool.length ? pool : entryDays
    if (from.length) onOpen(from[Math.floor(Math.random() * from.length)])
  }

  if (!entryDays.length) {
    return (
      <Card>
        <div className="py-6 text-center">
          <p className="text-3xl">📖</p>
          <p className="mt-2 text-[15px] font-bold text-ink">Tu historia empieza hoy</p>
          <p className="mt-1 text-[13px] text-muted">Cada día que escribas o subas una foto aparecerá aquí, en tu calendario y en tu línea del tiempo.</p>
        </div>
      </Card>
    )
  }

  let lastMonth = ''
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.15fr] lg:items-start">
      <div className="space-y-3">
        <MonthCalendar onOpen={onOpen} />
        {entryDays.length > 1 && (
          <button onClick={random} className="flex w-full items-center gap-3 rounded-[22px] bg-gradient-to-r from-lavender to-accent-deep p-3.5 text-left text-white transition active:scale-[0.99]">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-white/20">
              <Dices size={20} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-bold">Abrir un recuerdo al azar</span>
              <span className="block text-[12px] opacity-85">Vuelve a un día de tu vida</span>
            </span>
          </button>
        )}
      </div>

      <div>
        <div className="relative mb-3">
          <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar en tu diario…" aria-label="Buscar en tu diario" className={`${inputCls} pl-11`} />
        </div>
        {results && (
          <p className="mb-2 px-1 text-[12px] font-semibold text-muted">
            {results.length === 0 ? 'No hay nada con esas palabras' : `${results.length} ${results.length === 1 ? 'día' : 'días'}`}
          </p>
        )}
        <ol className="space-y-3">
          {list.slice(0, limit).map((d) => {
            const month = formatMonth(monthOf(d))
            const header = !results && month !== lastMonth
            lastMonth = month
            return (
              <li key={d}>
                {header && <p className="mb-2 mt-4 px-1 text-[12px] font-bold uppercase tracking-[0.14em] text-muted first:mt-0">{month}</p>}
                <DayRow s={daySummary(data, d)} onOpen={() => onOpen(d)} />
              </li>
            )
          })}
        </ol>
        {list.length > limit && (
          <Button variant="ghost" className="mt-4 w-full" onClick={() => setLimit(limit + 30)}>
            Ver días anteriores
          </Button>
        )}
      </div>
    </div>
  )
}

/** Calendario del mes: cada día con su foto de portada, su ánimo o una marca si escribiste. */
function MonthCalendar({ onOpen }: { onOpen: (d: DateKey) => void }) {
  const { data, today } = useApp()
  const [month, setMonth] = useState(monthOf(today))
  const days = daysInMonth(month)
  const lead = dow(days[0])
  const inMonth = days.filter((d) => d <= today && hasEntry(data.journal[d]))
  const moods = inMonth.map((d) => data.journal[d].mood).filter((m): m is NonNullable<typeof m> => !!m)
  const moodAvg = moods.length ? Math.round(moods.reduce((s, m) => s + m, 0) / moods.length) : 0

  return (
    <Card className="!p-4">
      <div className="mb-3 flex items-center justify-between">
        <button onClick={() => setMonth(addMonths(month, -1))} aria-label="Mes anterior" className="grid h-9 w-9 place-items-center rounded-full transition hover:bg-cream">
          <ChevronLeft size={18} />
        </button>
        <p className="text-[15px] font-extrabold text-ink">{formatMonth(month)}</p>
        <button onClick={() => setMonth(addMonths(month, 1))} disabled={month >= monthOf(today)} aria-label="Mes siguiente" className="grid h-9 w-9 place-items-center rounded-full transition hover:bg-cream disabled:opacity-30">
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAY_LETTERS.map((l) => (
          <p key={l} className="pb-1 text-center text-[11px] font-bold text-muted">
            {l}
          </p>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={`e${i}`} />
        ))}
        {days.map((d) => {
          const j = data.journal[d]
          const future = d > today
          const has = !future && hasEntry(j)
          const cover = has ? j.photos[0] : undefined
          return (
            <button
              key={d}
              disabled={!has}
              onClick={() => onOpen(d)}
              aria-label={has ? `Ver ${formatDay(d, today)}` : undefined}
              className={`relative aspect-square overflow-hidden rounded-xl text-[12px] font-bold transition ${
                cover ? 'text-white' : has ? 'bg-lilac/70 text-ink hover:bg-lilac' : future ? 'text-muted/40' : 'bg-cream/70 text-muted'
              } ${d === today ? 'ring-2 ring-lavender ring-offset-1 ring-offset-surface' : ''}`}
            >
              {cover && (
                <span className="absolute inset-0">
                  <Photo id={cover} small />
                  <span className="absolute inset-0 bg-black/25" />
                </span>
              )}
              <span className="absolute left-1 top-0.5 drop-shadow-sm">{fromKey(d).getDate()}</span>
              {has && !cover && j.mood && <span className="absolute inset-x-0 bottom-0.5 text-center text-[15px] leading-none">{MOODS[j.mood - 1].emoji}</span>}
              {has && !cover && !j.mood && <span className="absolute bottom-1.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-lavender" />}
            </button>
          )
        })}
      </div>
      <p className="mt-3 text-center text-[12px] text-muted">
        {inMonth.length === 0 ? (
          'Ningún día guardado este mes'
        ) : (
          <>
            <b className="text-ink">{inMonth.length}</b> {inMonth.length === 1 ? 'día guardado' : 'días guardados'}
            {moodAvg > 0 && (
              <>
                {' '}
                · ánimo medio {MOODS[moodAvg - 1].emoji} <b className="text-ink">{MOODS[moodAvg - 1].label.toLowerCase()}</b>
              </>
            )}
          </>
        )}
      </p>
    </Card>
  )
}

function DayRow({ s, onOpen }: { s: DaySummary; onOpen: () => void }) {
  const { today } = useApp()
  const date = fromKey(s.day)
  const weekday = new Intl.DateTimeFormat('es-ES', { weekday: 'short' }).format(date).replace('.', '')
  return (
    <button onClick={onOpen} className="card-shadow flex w-full animate-fade-up gap-3 rounded-[24px] border border-black/[0.04] bg-surface p-3 text-left shadow-[0_1px_2px_rgba(39,39,42,0.04)] transition hover:border-lavender/40">
      <div className="flex w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-cream py-2">
        <span className="text-[11px] font-bold uppercase text-muted">{weekday}</span>
        <span className="text-[22px] font-extrabold leading-none text-ink">{date.getDate()}</span>
        {s.mood && <span className="mt-1 text-lg leading-none">{MOODS[s.mood - 1].emoji}</span>}
      </div>
      <div className="min-w-0 flex-1 py-0.5">
        <p className="text-[12px] font-semibold text-lavender-dark">{formatDay(s.day, today)}</p>
        {s.title && <p className="mt-0.5 truncate text-[15px] font-extrabold text-ink">{s.title}</p>}
        {s.note ? (
          <p className={`mt-0.5 text-[14px] leading-snug text-ink/85 ${s.title ? 'line-clamp-1' : 'line-clamp-2'}`}>{s.note}</p>
        ) : (
          !s.title && <p className="mt-0.5 text-[13px] italic text-muted">{s.photos.length ? 'Un día guardado en fotos' : 'Sin escribir'}</p>
        )}
        <div className="mt-1.5 flex flex-wrap gap-1">
          {s.habitsDue > 0 && (
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${s.habitsDone.length === s.habitsDue ? 'bg-mint-soft text-mint-dark' : 'bg-cream text-muted'}`}>
              🌿 {s.habitsDone.length}/{s.habitsDue}
            </span>
          )}
          {s.photos.length > 1 && <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-bold text-muted">📸 {s.photos.length}</span>}
          {s.gratitude.length > 0 && <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-bold text-rose-400">❤️ {s.gratitude.length}</span>}
        </div>
      </div>
      {s.photos[0] && (
        <div className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-2xl bg-cream">
          <Photo id={s.photos[0]} small />
        </div>
      )}
    </button>
  )
}

/* ---------- Fotos ---------- */

function PhotoGrid({ onOpenDay }: { onOpenDay: (d: DateKey) => void }) {
  const { data, today } = useApp()
  const [viewer, setViewer] = useState<Viewer>(null)
  const days = Object.keys(data.journal)
    .filter((d) => data.journal[d].photos.length > 0)
    .sort((a, b) => (a < b ? 1 : -1))
  const all = days.flatMap((d) => data.journal[d].photos.map((id) => ({ id, day: d })))
  if (!all.length) {
    return (
      <Card>
        <div className="py-6 text-center">
          <p className="text-3xl">📸</p>
          <p className="mt-2 text-[15px] font-bold text-ink">Tu álbum está vacío</p>
          <p className="mt-1 text-[13px] text-muted">Añade fotos a tus días desde “Escribir” y aquí verás tu vida en imágenes.</p>
        </div>
      </Card>
    )
  }
  const byMonth = new Map<string, { id: string; day: DateKey; i: number }[]>()
  all.forEach((p, i) => {
    const m = monthOf(p.day)
    byMonth.set(m, [...(byMonth.get(m) ?? []), { ...p, i }])
  })
  return (
    <div className="space-y-5">
      {[...byMonth.entries()].map(([m, items]) => (
        <section key={m}>
          <p className="mb-2 px-1 text-[12px] font-bold uppercase tracking-[0.14em] text-muted">
            {formatMonth(m)} · {items.length}
          </p>
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-6">
            {items.map((p) => (
              <button key={p.id} onClick={() => setViewer({ photos: all.map((x) => x.id), index: p.i })} className="relative aspect-square overflow-hidden rounded-2xl bg-cream">
                <Photo id={p.id} small className="transition hover:scale-105" />
                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur">
                  {p.day === today ? 'Hoy' : `${fromKey(p.day).getDate()} ${new Intl.DateTimeFormat('es-ES', { month: 'short' }).format(fromKey(p.day)).replace('.', '')}`}
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
      <PhotoViewer viewer={viewer} onClose={() => setViewer(null)} onOpenDay={onOpenDay} />
    </div>
  )
}

/* ---------- Detalle de un día ---------- */

function DayDetailSheet({ day, onClose, onEdit }: { day: DateKey | null; onClose: () => void; onEdit: (d: DateKey) => void }) {
  const { data, today } = useApp()
  const [viewer, setViewer] = useState<Viewer>(null)
  const s = day ? daySummary(data, day) : null
  return (
    <Modal open={!!day} onClose={onClose} title={day ? formatDay(day, today) : ''} wide>
      {s && (
        <div className="space-y-4">
          {s.photos.length > 0 && (
            <div>
              <button onClick={() => setViewer({ photos: s.photos, index: 0, day: s.day })} className="block aspect-[4/3] w-full overflow-hidden rounded-[22px] bg-cream">
                <Photo id={s.photos[0]} />
              </button>
              {s.photos.length > 1 && (
                <div className="mt-1.5 grid grid-cols-6 gap-1.5">
                  {s.photos.slice(1).map((p, i) => (
                    <button key={p} onClick={() => setViewer({ photos: s.photos, index: i + 1, day: s.day })} className="aspect-square overflow-hidden rounded-xl bg-cream">
                      <Photo id={p} small />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {s.title && <h3 className="text-[22px] font-extrabold leading-tight tracking-tight text-ink">{s.title}</h3>}
          {s.mood && (
            <p className="text-[14px] text-ink">
              <span className="mr-1.5 align-middle text-2xl">{MOODS[s.mood - 1].emoji}</span> Te sentiste <b>{MOODS[s.mood - 1].label.toLowerCase()}</b>
            </p>
          )}
          {s.note && <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink">{s.note}</p>}
          {s.gratitude.length > 0 && (
            <div className="rounded-2xl bg-lilac/50 p-3">
              <p className="mb-1 text-[12px] font-bold text-rose-500">❤️ AGRADECISTE</p>
              <ul className="space-y-0.5 text-[14px] text-ink">
                {s.gratitude.map((g, i) => (
                  <li key={i}>· {g}</li>
                ))}
              </ul>
            </div>
          )}
          <DaySummaryCard s={s} />
          <Button variant="ghost" className="w-full" onClick={() => onEdit(s.day)}>
            <PenLine size={16} /> Editar este día
          </Button>
        </div>
      )}
      <PhotoViewer viewer={viewer} onClose={() => setViewer(null)} />
    </Modal>
  )
}
