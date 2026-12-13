import { useEffect, useRef, useState } from 'react'
import { BookOpen, Camera, ChevronLeft, ChevronRight, Heart, ImageOff, ImagePlus, Images, Loader2, PenLine, Trash2 } from 'lucide-react'
import { Card, PageTitle } from '../../components/Card'
import { MoodPicker } from '../../components/MoodPicker'
import { Button, inputCls, Modal, Segmented, useConfirm, useToast } from '../../components/ui'
import { MOODS } from '../../lib/areas'
import { addDays, formatDay, fromKey } from '../../lib/date'
import { daySummary, daysWithContent, memories, type DaySummary } from '../../lib/daylog'
import { compressImage, deletePhoto, newPhotoId, savePhoto, usePhoto } from '../../lib/photos'
import type { DateKey } from '../../lib/types'
import { useApp } from '../../state/AppContext'

const PROMPTS = [
  '¿Qué ha sido lo mejor de hoy?',
  '¿Qué has aprendido hoy?',
  '¿Qué te ha hecho sonreír?',
  '¿Cómo te has sentido y por qué?',
  '¿Qué harías distinto mañana?',
  '¿De qué estás orgulloso hoy?',
  'Cuéntale a tu yo del futuro cómo fue tu día…',
]

type DiaryTab = 'write' | 'story' | 'photos'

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
      {tab === 'story' && <Timeline onOpen={setDetail} />}
      {tab === 'photos' && <PhotoGrid onOpen={setDetail} />}
      <DayDetailSheet day={detail} onClose={() => setDetail(null)} onEdit={openToEdit} />
    </>
  )
}

/* ---------- Escribir ---------- */

function DayEditor({ day, setDay, onOpenDay }: { day: DateKey; setDay: (d: DateKey) => void; onOpenDay: (d: DateKey) => void }) {
  const { data, today, actions } = useApp()
  const entry = data.journal[day]
  const [note, setNote] = useState(entry?.note ?? '')
  const [gratitude, setGratitude] = useState(entry?.gratitude ?? ['', '', ''])
  const timer = useRef<number>(undefined)
  const prompt = PROMPTS[fromKey(day).getDate() % PROMPTS.length]
  const mems = day === today ? memories(data, today) : []

  // Al cambiar de día, carga lo escrito.
  useEffect(() => {
    setNote(data.journal[day]?.note ?? '')
    setGratitude(data.journal[day]?.gratitude ?? ['', '', ''])
  }, [day]) // eslint-disable-line react-hooks/exhaustive-deps

  // Guardado automático mientras escribes (sin guardar en cada tecla). Si cambias de día, se guarda antes.
  const pending = useRef<{ day: DateKey; patch: { note?: string; gratitude?: string[] } } | null>(null)
  const flush = () => {
    window.clearTimeout(timer.current)
    if (pending.current) actions.setJournal(pending.current.day, pending.current.patch)
    pending.current = null
  }
  const schedule = (patch: { note?: string; gratitude?: string[] }) => {
    window.clearTimeout(timer.current)
    pending.current = { day, patch: { ...pending.current?.patch, ...patch } }
    timer.current = window.setTimeout(flush, 500)
  }
  useEffect(() => flush, [day]) // eslint-disable-line react-hooks/exhaustive-deps

  const go = (n: number) => {
    const next = addDays(day, n)
    if (next <= today) setDay(next)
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
            {day !== today && (
              <button onClick={() => setDay(today)} className="text-[12px] font-semibold text-lavender-dark">
                Volver a hoy
              </button>
            )}
          </div>
          <button onClick={() => go(1)} disabled={day >= today} aria-label="Día siguiente" className="grid h-10 w-10 place-items-center rounded-full bg-surface text-ink shadow-sm transition hover:bg-lilac/60 disabled:opacity-30">
            <ChevronRight size={18} />
          </button>
        </div>

        <Card>
          <PhotoSlot day={day} photo={entry?.photo} />

          <p className="mt-5 text-[13px] font-bold text-ink">¿Cómo te has sentido?</p>
          <div className="mt-2">
            <MoodPicker value={entry?.mood} onChange={(m) => actions.setMood(m, day)} />
          </div>

          <p className="mt-5 text-[13px] font-bold text-ink">¿Qué tal fue tu día?</p>
          <textarea
            value={note}
            onChange={(e) => {
              setNote(e.target.value)
              schedule({ note: e.target.value })
            }}
            onBlur={flush}
            placeholder={prompt}
            rows={7}
            maxLength={5000}
            className={`${inputCls} mt-2 min-h-[180px] resize-y text-[15px] leading-relaxed`}
          />
          <p className="mt-1.5 text-right text-[11px] text-muted">Se guarda solo ✓</p>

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
                maxLength={120}
                placeholder={['Algo que te ha pasado', 'Alguien de tu vida', 'Algo pequeño de hoy'][i]}
                className={inputCls}
              />
            ))}
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <DaySummaryCard s={daySummary(data, day)} />
        {mems.map((m) => (
          <MemoryCard key={m.day} day={m.day} label={m.label} onOpen={() => onOpenDay(m.day)} />
        ))}
      </div>
    </div>
  )
}

/** La foto existe en el diario pero no está en este dispositivo ni se pudo traer de la nube. */
function PhotoMissing() {
  return (
    <div className="flex aspect-[4/3] flex-col items-center justify-center gap-1.5 px-6 text-center text-muted">
      <ImageOff size={26} />
      <p className="text-[13px] font-semibold">Foto no disponible en este dispositivo</p>
      <p className="text-[11px]">Se ve en el dispositivo donde la hiciste. Con cuenta, se sincroniza sola.</p>
    </div>
  )
}

/** Foto del día: añadir, ver, cambiar o quitar. */
function PhotoSlot({ day, photo }: { day: DateKey; photo?: string }) {
  const { actions } = useApp()
  const toast = useToast()
  const confirm = useConfirm()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const url = usePhoto(photo)

  const pick = async (file: File) => {
    setBusy(true)
    try {
      const blob = await compressImage(file)
      const id = newPhotoId(day)
      await savePhoto(id, blob)
      if (photo) void deletePhoto(photo)
      actions.setPhoto(day, id)
      toast({ emoji: '📸', message: 'Foto guardada en tu diario' })
    } catch {
      toast({ emoji: '⚠️', message: 'No se pudo usar esa foto. Prueba con otra.' })
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!photo) return
    if (!(await confirm({ title: '¿Quitar la foto de este día?', confirmLabel: 'Quitar', danger: true }))) return
    void deletePhoto(photo)
    actions.setPhoto(day, null)
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void pick(f)
          e.target.value = ''
        }}
      />
      {photo ? (
        <div className="relative overflow-hidden rounded-[22px] bg-cream">
          {url ? <img src={url} alt="Foto del día" className="aspect-[4/3] w-full object-cover" /> : url === null ? <PhotoMissing /> : <div className="grid aspect-[4/3] place-items-center"><Loader2 className="animate-spin text-muted" /></div>}
          <div className="absolute bottom-3 right-3 flex gap-2">
            <button onClick={() => input.current?.click()} className="flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-[12px] font-semibold text-white backdrop-blur">
              <Camera size={14} /> Cambiar
            </button>
            <button onClick={remove} title="Quitar foto" className="grid h-8 w-8 place-items-center rounded-full bg-black/55 text-white backdrop-blur">
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => input.current?.click()}
          disabled={busy}
          className="flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 rounded-[22px] border-2 border-dashed border-lavender/35 bg-lilac/25 text-lavender-dark transition hover:border-lavender/70 hover:bg-lilac/50"
        >
          {busy ? <Loader2 className="animate-spin" /> : <ImagePlus size={30} strokeWidth={1.6} />}
          <span className="text-[14px] font-bold">{busy ? 'Guardando foto…' : 'Añade la foto de tu día'}</span>
          <span className="text-[12px] text-muted">Un momento que quieras recordar</span>
        </button>
      )}
    </>
  )
}

function DaySummaryCard({ s }: { s: DaySummary }) {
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
      <Facts s={s} className="mt-4" />
      {s.habitsDue === 0 && s.tasksDone.length === 0 && s.actions === 0 && <p className="text-[13px] text-muted">Aún no hay nada registrado este día.</p>}
    </Card>
  )
}

function Facts({ s, className = '' }: { s: DaySummary; className?: string }) {
  const facts = [
    s.water > 0 && `💧 ${s.water} vasos`,
    s.sleep !== undefined && `😴 ${String(s.sleep).replace('.', ',')} h`,
    s.focus > 0 && `🎧 ${s.focus} min Focus`,
    s.mindful > 0 && `🫧 ${s.mindful} min respirando`,
    s.noSpend && '🧘 Sin gastos',
  ].filter(Boolean) as string[]
  if (!facts.length) return null
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {facts.map((f) => (
        <span key={f} className="rounded-full bg-cream px-2.5 py-1 text-[12px] font-semibold text-ink/80">
          {f}
        </span>
      ))}
    </div>
  )
}

function MemoryCard({ day, label, onOpen }: { day: DateKey; label: string; onOpen: () => void }) {
  const { data } = useApp()
  const j = data.journal[day]
  const url = usePhoto(j?.photo)
  return (
    <button onClick={onOpen} className="block w-full animate-fade-up overflow-hidden rounded-[28px] bg-gradient-to-br from-lilac to-surface text-left ring-1 ring-lavender/20 transition hover:ring-lavender/50">
      {url && <img src={url} alt="" className="aspect-[16/9] w-full object-cover" />}
      <div className="p-4">
        <p className="text-[11px] font-bold tracking-[0.16em] text-lavender">✨ {label.toUpperCase()}</p>
        <p className="mt-1 line-clamp-3 text-[14px] leading-relaxed text-ink">{j?.note || 'Un día que guardaste con una foto.'}</p>
      </div>
    </button>
  )
}

/* ---------- Tu historia ---------- */

function Timeline({ onOpen }: { onOpen: (d: DateKey) => void }) {
  const { data, today } = useApp()
  const [limit, setLimit] = useState(20)
  const days = daysWithContent(data, today)

  if (!days.length) {
    return (
      <Card>
        <div className="py-6 text-center">
          <p className="text-3xl">📖</p>
          <p className="mt-2 text-[15px] font-bold text-ink">Tu historia empieza hoy</p>
          <p className="mt-1 text-[13px] text-muted">Cada día que registres aparecerá aquí, con tus hábitos, tu diario y tu foto.</p>
        </div>
      </Card>
    )
  }

  let lastMonth = ''
  return (
    <div className="mx-auto max-w-2xl">
      <p className="mb-3 text-center text-[13px] text-muted">
        <b className="text-ink">{days.length}</b> {days.length === 1 ? 'día vivido' : 'días vividos'} con LIFE RESET
      </p>
      <ol className="space-y-3">
        {days.slice(0, limit).map((d) => {
          const month = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(fromKey(d))
          const header = month !== lastMonth
          lastMonth = month
          return (
            <li key={d}>
              {header && <p className="mb-2 mt-4 px-1 text-[12px] font-bold uppercase tracking-[0.14em] text-muted first:mt-0">{month}</p>}
              <DayRow s={daySummary(data, d)} onOpen={() => onOpen(d)} />
            </li>
          )
        })}
      </ol>
      {days.length > limit && (
        <Button variant="ghost" className="mt-4 w-full" onClick={() => setLimit(limit + 30)}>
          Ver días anteriores
        </Button>
      )}
    </div>
  )
}

function DayRow({ s, onOpen }: { s: DaySummary; onOpen: () => void }) {
  const { today } = useApp()
  const url = usePhoto(s.photo)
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
        {s.note ? <p className="mt-0.5 line-clamp-2 text-[14px] leading-snug text-ink">{s.note}</p> : <p className="mt-0.5 text-[13px] italic text-muted">Sin escribir</p>}
        <div className="mt-1.5 flex flex-wrap gap-1">
          {s.habitsDue > 0 && (
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${s.habitsDone.length === s.habitsDue ? 'bg-mint-soft text-mint-dark' : 'bg-cream text-muted'}`}>
              🌿 {s.habitsDone.length}/{s.habitsDue}
            </span>
          )}
          {s.tasksDone.length > 0 && <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-bold text-muted">✅ {s.tasksDone.length}</span>}
          {s.sleep !== undefined && <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-bold text-muted">😴 {String(s.sleep).replace('.', ',')}h</span>}
        </div>
      </div>
      {s.photo && <div className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-2xl bg-cream">{url && <img src={url} alt="" className="h-full w-full object-cover" />}</div>}
    </button>
  )
}

/* ---------- Fotos ---------- */

function PhotoGrid({ onOpen }: { onOpen: (d: DateKey) => void }) {
  const { data } = useApp()
  const days = Object.entries(data.journal)
    .filter(([, j]) => j.photo)
    .map(([d]) => d)
    .sort((a, b) => (a < b ? 1 : -1))
  if (!days.length) {
    return (
      <Card>
        <div className="py-6 text-center">
          <p className="text-3xl">📸</p>
          <p className="mt-2 text-[15px] font-bold text-ink">Tu álbum está vacío</p>
          <p className="mt-1 text-[13px] text-muted">Sube una foto cada día desde “Escribir” y aquí verás tu vida en imágenes.</p>
        </div>
      </Card>
    )
  }
  return (
    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-6">
      {days.map((d) => (
        <PhotoTile key={d} day={d} photo={data.journal[d].photo!} onOpen={() => onOpen(d)} />
      ))}
    </div>
  )
}

function PhotoTile({ day, photo, onOpen }: { day: DateKey; photo: string; onOpen: () => void }) {
  const url = usePhoto(photo)
  const date = fromKey(day)
  return (
    <button onClick={onOpen} className="relative aspect-square overflow-hidden rounded-2xl bg-cream">
      {url ? <img src={url} alt="" loading="lazy" className="h-full w-full object-cover transition hover:scale-105" /> : url === null && <ImageOff className="absolute inset-0 m-auto text-muted" size={22} />}
      <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur">
        {date.getDate()} {new Intl.DateTimeFormat('es-ES', { month: 'short' }).format(date).replace('.', '')}
      </span>
    </button>
  )
}

/* ---------- Detalle de un día ---------- */

function DayDetailSheet({ day, onClose, onEdit }: { day: DateKey | null; onClose: () => void; onEdit: (d: DateKey) => void }) {
  const { data, today } = useApp()
  const s = day ? daySummary(data, day) : null
  const url = usePhoto(s?.photo)
  return (
    <Modal open={!!day} onClose={onClose} title={day ? formatDay(day, today) : ''} wide>
      {s && (
        <div className="space-y-4">
          {s.photo && <div className="overflow-hidden rounded-[22px] bg-cream">{url ? <img src={url} alt="Foto del día" className="w-full object-cover" /> : url === null ? <PhotoMissing /> : <div className="grid aspect-[4/3] place-items-center"><Loader2 className="animate-spin text-muted" /></div>}</div>}
          {s.mood && (
            <p className="text-[14px] text-ink">
              <span className="mr-1.5 text-2xl align-middle">{MOODS[s.mood - 1].emoji}</span> Te sentiste <b>{MOODS[s.mood - 1].label.toLowerCase()}</b>
            </p>
          )}
          {s.note && <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink">{s.note}</p>}
          {s.gratitude.length > 0 && (
            <div className="rounded-2xl bg-rose-50 p-3">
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
    </Modal>
  )
}
