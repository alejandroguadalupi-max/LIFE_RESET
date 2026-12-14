import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Lock, PenLine } from 'lucide-react'
import { MOODS } from '../../lib/areas'
import { fromKey } from '../../lib/date'
import { daySummary, hasEntry } from '../../lib/daylog'
import { missionFor } from '../../lib/missions'
import type { DateKey } from '../../lib/types'
import { useApp } from '../../state/AppContext'
import { Photo, PhotoViewer, type Viewer } from './photoParts'

/** Página que se está pasando: de `from` a `to`, girando sobre el lomo (izquierda). */
interface Flip {
  id: number
  from: number
  to: number
  dir: 1 | -1
  angle: number
  anim: boolean
  /** true: al terminar se queda en `to` · false: vuelve atrás · null: aún arrastrando. */
  commit: boolean | null
}

const COVER = -1
const reduceMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Papel con renglones y margen, como un cuaderno. */
const PAPER: CSSProperties = {
  backgroundColor: '#fbf6ea',
  backgroundImage:
    'linear-gradient(to right, transparent 34px, rgba(214,92,92,0.35) 34px, rgba(214,92,92,0.35) 35.5px, transparent 35.5px), repeating-linear-gradient(to bottom, transparent 0, transparent 31px, rgba(96,125,170,0.2) 31px, rgba(96,125,170,0.2) 32px)',
  backgroundAttachment: 'local',
}

/** El diario como un libro: cada página es un día, con su foto y lo que escribiste. */
export function DiaryBook({ jumpTo, onJumped, onWriteToday }: { jumpTo: DateKey | null; onJumped: () => void; onWriteToday: () => void }) {
  const { data, today } = useApp()
  const pages = useMemo(() => {
    const days = Object.keys(data.journal)
      .filter((d) => d <= today && hasEntry(data.journal[d]))
      .sort()
    if (!days.includes(today)) days.push(today)
    return days
  }, [data.journal, today])

  const [idx, setIdx] = useState(COVER)
  const [flip, setFlipState] = useState<Flip | null>(null)
  const flipRef = useRef<Flip | null>(null)
  const setFlip = (f: Flip | null) => {
    flipRef.current = f
    setFlipState(f)
  }
  /** Termina el giro aunque el navegador no avise del final de la animación (pestaña oculta, etc.). */
  const settle = (f: Flip) => {
    setFlip(f)
    window.setTimeout(() => {
      if (flipRef.current?.id === f.id && flipRef.current.anim) finish()
    }, 750)
  }
  const [viewer, setViewer] = useState<Viewer>(null)
  const drag = useRef<{ x: number; y: number; w: number; started: boolean; target: EventTarget | null } | null>(null)

  const turnTo = useCallback(
    (to: number) => {
      if (flipRef.current || to === idx || to < COVER || to >= pages.length) return
      if (reduceMotion()) return setIdx(to)
      const dir = to > idx ? 1 : -1
      setFlip({ id: Date.now(), from: idx, to, dir, angle: dir === 1 ? 0 : -180, anim: false, commit: null })
      window.setTimeout(() => {
        const f = flipRef.current
        if (f) settle({ ...f, angle: dir === 1 ? -180 : 0, anim: true, commit: true })
      }, 30)
    },
    [idx, pages.length],
  )

  // Abrir el libro por un día concreto (desde el índice, la búsqueda o un recuerdo).
  useEffect(() => {
    if (!jumpTo) return
    const k = pages.indexOf(jumpTo)
    if (k >= 0) {
      if (idx === COVER || reduceMotion()) setIdx(k)
      else turnTo(k)
    }
    onJumped()
  }, [jumpTo]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (idx >= pages.length) setIdx(pages.length - 1)
  }, [idx, pages.length])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (viewer || (e.target as HTMLElement)?.closest?.('input, textarea')) return
      if (e.key === 'ArrowRight') turnTo(idx + 1)
      if (e.key === 'ArrowLeft') turnTo(idx - 1)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [idx, turnTo, viewer])

  const finish = () => {
    const f = flipRef.current
    if (!f || f.commit === null) return
    if (f.commit) setIdx(f.to)
    setFlip(null)
  }

  const onDown = (e: React.PointerEvent) => {
    if (flipRef.current) return
    drag.current = { x: e.clientX, y: e.clientY, w: e.currentTarget.getBoundingClientRect().width, started: false, target: e.target }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.started) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) return void (drag.current = null)
      if (Math.abs(dx) < 12) return
      const dir = dx < 0 ? 1 : -1
      const to = idx + dir
      if (to < COVER || to >= pages.length) return void (drag.current = null)
      d.started = true
      e.currentTarget.setPointerCapture(e.pointerId)
      setFlip({ id: Date.now(), from: idx, to, dir, angle: dir === 1 ? 0 : -180, anim: false, commit: null })
      return
    }
    const f = flipRef.current
    if (!f) return
    const frac = Math.max(-1, Math.min(1, dx / d.w))
    const angle = f.dir === 1 ? Math.max(-180, Math.min(0, frac * 180)) : Math.max(-180, Math.min(0, -180 + frac * 180))
    setFlip({ ...f, angle })
  }
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (d.started) {
      const f = flipRef.current
      if (!f) return
      const done = f.dir === 1 ? f.angle < -55 : f.angle > -125
      const end = (f.dir === 1) === done ? -180 : 0
      if (Math.abs(f.angle - end) < 1) {
        if (done) setIdx(f.to)
        return setFlip(null)
      }
      return settle({ ...f, angle: end, anim: true, commit: done })
    }
    // Un toque: en los bordes pasa la página; en la portada, abre por el último día.
    if ((d.target as HTMLElement)?.closest?.('button, a, input, textarea')) return
    if (Math.abs(e.clientX - d.x) > 8) return
    if (idx === COVER) return turnTo(pages.length - 1)
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left
    if (x > d.w * 0.72) turnTo(idx + 1)
    else if (x < d.w * 0.28) turnTo(idx - 1)
  }

  const leaf = (k: number) =>
    k === COVER ? <Cover pages={pages} /> : <Page day={pages[k]} number={k + 1} onPhoto={(photos, index) => setViewer({ photos, index, day: pages[k] })} onWriteToday={onWriteToday} />

  const baseIndex = flip ? (flip.dir === 1 ? flip.to : flip.from) : idx
  const sheetIndex = flip ? (flip.dir === 1 ? flip.from : flip.to) : null
  const shade = flip ? Math.sin((-flip.angle * Math.PI) / 180) : 0
  const day = idx >= 0 ? pages[idx] : null

  return (
    <div>
      <div
        className="relative mx-auto h-[min(72vh,640px)] min-h-[460px] w-full max-w-[460px] select-none"
        style={{ perspective: '2000px', touchAction: 'pan-y' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          drag.current = null
          const f = flipRef.current
          if (f && f.commit === null) settle({ ...f, angle: f.dir === 1 ? 0 : -180, anim: true, commit: false })
        }}
      >
        {/* Grosor del libro: hojas de debajo */}
        <div className="absolute inset-0 translate-x-[5px] translate-y-[5px] rounded-r-[18px] rounded-l-[6px] bg-[#e9dfc8] shadow-[0_24px_50px_-20px_rgba(40,25,10,0.55)]" />
        <div className="absolute inset-0 translate-x-[2.5px] translate-y-[2.5px] rounded-r-[18px] rounded-l-[6px] bg-[#f1e8d4]" />

        <div className="absolute inset-0">{leaf(baseIndex)}</div>
        {flip && <div className="pointer-events-none absolute inset-0 rounded-r-[18px] bg-black" style={{ opacity: 0.18 * shade }} />}

        {flip && sheetIndex !== null && (
          <div
            className="absolute inset-0"
            style={{
              transformOrigin: 'left center',
              transformStyle: 'preserve-3d',
              transform: `rotateY(${flip.angle}deg)`,
              transition: flip.anim ? 'transform 0.6s cubic-bezier(0.25, 0.8, 0.3, 1)' : 'none',
            }}
            onTransitionEnd={(e) => e.propertyName === 'transform' && finish()}
          >
            <div className="absolute inset-0" style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}>
              {leaf(sheetIndex)}
              <div className="pointer-events-none absolute inset-0 rounded-r-[18px] bg-gradient-to-l from-black/25 to-transparent" style={{ opacity: shade }} />
            </div>
            <div
              className="absolute inset-0 rounded-l-[18px] rounded-r-[6px]"
              style={{ ...PAPER, backgroundImage: 'none', transform: 'rotateY(180deg)', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
            >
              <div className="absolute inset-0 rounded-l-[18px] bg-gradient-to-r from-black/[0.06] via-transparent to-black/15" />
            </div>
          </div>
        )}
      </div>

      <div className="mx-auto mt-4 flex max-w-[460px] items-center justify-between gap-2">
        <button onClick={() => turnTo(idx - 1)} disabled={idx === COVER} aria-label="Página anterior" className="grid h-11 w-11 place-items-center rounded-full bg-surface text-ink ring-1 ring-black/[0.06] disabled:opacity-30">
          <ChevronLeft size={20} />
        </button>
        <div className="min-w-0 text-center">
          <p className="truncate text-[14px] font-bold text-ink">{day ? longDate(day) : 'Portada'}</p>
          <p className="text-[12px] text-muted">{idx === COVER ? `${pages.length} ${pages.length === 1 ? 'página' : 'páginas'}` : `Página ${idx + 1} de ${pages.length}`}</p>
        </div>
        <button onClick={() => turnTo(idx + 1)} disabled={idx >= pages.length - 1} aria-label="Página siguiente" className="grid h-11 w-11 place-items-center rounded-full bg-surface text-ink ring-1 ring-black/[0.06] disabled:opacity-30">
          <ChevronRight size={20} />
        </button>
      </div>
      {idx !== pages.length - 1 && (
        <button onClick={() => turnTo(pages.length - 1)} className="mx-auto mt-2 block text-[13px] font-semibold text-lavender-dark">
          Ir a hoy
        </button>
      )}
      <PhotoViewer viewer={viewer} onClose={() => setViewer(null)} />
    </div>
  )
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const longDate = (d: DateKey) => cap(fromKey(d).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))

function Cover({ pages }: { pages: DateKey[] }) {
  const { data } = useApp()
  const name = data.settings.userName
  const first = pages[0]
  const y1 = first.slice(0, 4)
  const y2 = pages[pages.length - 1].slice(0, 4)
  return (
    <div className="absolute inset-0 overflow-hidden rounded-r-[18px] rounded-l-[6px] bg-gradient-to-br from-[#6b2d3f] via-[#55203a] to-[#3a1428] text-[#f6e7c1] shadow-[inset_0_0_60px_rgba(0,0,0,0.35)]">
      <div className="absolute inset-y-0 left-0 w-7 bg-gradient-to-r from-black/40 via-black/15 to-transparent" />
      <div className="absolute inset-3 left-9 rounded-[12px] border-2 border-dashed border-[#f6e7c1]/30" />
      <div className="absolute inset-y-0 right-10 w-5 bg-gradient-to-r from-[#2a0e1c] to-[#4a1a30] shadow-[0_0_8px_rgba(0,0,0,0.4)]" />
      <div className="relative flex h-full flex-col items-center justify-center px-12 text-center">
        <p className="text-[13px] font-semibold uppercase tracking-[0.35em] text-[#f6e7c1]/70">Mi diario</p>
        <p className="mt-3 font-hand text-[64px] font-bold leading-none" style={{ textShadow: '0 2px 0 rgba(0,0,0,0.25)' }}>
          {name || 'Mis días'}
        </p>
        <p className="mt-4 font-book text-[18px] italic text-[#f6e7c1]/85">{y1 === y2 ? y1 : `${y1} – ${y2}`}</p>
        <p className="mt-1 text-[13px] text-[#f6e7c1]/60">
          {pages.length} {pages.length === 1 ? 'día guardado' : 'días guardados'}
        </p>
        {data.settings.diaryLock && (
          <span className="mt-6 grid h-11 w-11 place-items-center rounded-full bg-[#f6e7c1]/15">
            <Lock size={18} />
          </span>
        )}
        <p className="absolute bottom-6 left-0 right-0 text-center text-[12px] font-semibold text-[#f6e7c1]/60">Toca para abrir · desliza para pasar página</p>
      </div>
    </div>
  )
}

function Stamp({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-md border-2 px-2 py-0.5 text-[12px] font-extrabold uppercase tracking-wide ${className}`}>{children}</span>
}

function Page({ day, number, onPhoto, onWriteToday }: { day: DateKey; number: number; onPhoto: (photos: string[], index: number) => void; onWriteToday: () => void }) {
  const { data, today } = useApp()
  const s = daySummary(data, day)
  const d = fromKey(day)
  const mood = s.mood ? MOODS[s.mood - 1] : null
  const mission = data.missions[day] === missionFor(day).id ? missionFor(day) : null
  const blank = !s.title && !s.note && !s.photos.length && !s.gratitude.length && !s.mood

  return (
    <div className="absolute inset-0 overflow-hidden rounded-r-[18px] rounded-l-[6px] text-[#2f3a66] shadow-[0_10px_30px_-18px_rgba(40,25,10,0.5)]" style={PAPER}>
      <div className="h-full overflow-y-auto overscroll-contain pb-12 pl-12 pr-6 pt-5 [scrollbar-width:none]" style={PAPER}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-book text-[13px] uppercase tracking-[0.18em] text-[#8a7a62]">{cap(d.toLocaleDateString('es-ES', { weekday: 'long' }))}</p>
            <p className="font-book text-[20px] italic leading-tight text-[#4a3f30]">{d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          {mood && (
            <span className="grid h-12 w-12 shrink-0 rotate-[8deg] place-items-center rounded-full border-2 border-[#c0583f]/50 text-[26px]" title={mood.label}>
              {mood.emoji}
            </span>
          )}
        </div>

        {s.photos.length > 0 && (
          <div className="mt-4">
            <button onClick={() => onPhoto(s.photos, 0)} className="relative mx-auto block w-[86%] -rotate-2 bg-white p-2 pb-8 shadow-[0_8px_18px_-8px_rgba(0,0,0,0.45)]">
              <span className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-[-3deg] bg-[#f5e6a8]/85 shadow-sm" />
              <span className="block aspect-[4/3] overflow-hidden bg-[#eee]">
                <Photo id={s.photos[0]} />
              </span>
            </button>
            {s.photos.length > 1 && (
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {s.photos.slice(1).map((p, i) => (
                  <button key={p} onClick={() => onPhoto(s.photos, i + 1)} className={`block w-[26%] bg-white p-1 pb-3 shadow-[0_6px_12px_-6px_rgba(0,0,0,0.45)] ${i % 2 ? 'rotate-3' : '-rotate-2'}`}>
                    <span className="block aspect-square overflow-hidden bg-[#eee]">
                      <Photo id={p} small />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {s.title && <h3 className="mt-4 font-hand text-[32px] font-bold leading-[32px] text-[#1f2a5c]">{s.title}</h3>}
        {s.note && <p className="mt-2 whitespace-pre-wrap font-hand text-[23px] leading-[32px]">{s.note}</p>}

        {s.gratitude.length > 0 && (
          <div className="mt-4">
            <p className="font-hand text-[23px] font-bold leading-[32px] text-[#b4453a]">Hoy agradezco…</p>
            <ul>
              {s.gratitude.map((g, i) => (
                <li key={i} className="font-hand text-[22px] leading-[32px]">
                  ♥ {g}
                </li>
              ))}
            </ul>
          </div>
        )}

        {blank &&
          (day === today ? (
            <div className="mt-10 text-center">
              <p className="font-hand text-[28px] leading-[32px] text-[#8a7a62]">Esta página aún está en blanco…</p>
              <button onClick={onWriteToday} className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#2f3a66] px-4 py-2.5 text-[14px] font-bold text-[#fbf6ea]">
                <PenLine size={15} /> Escribir el día de hoy
              </button>
            </div>
          ) : (
            <p className="mt-10 text-center font-hand text-[26px] text-[#8a7a62]">Un día sin escribir.</p>
          ))}

        {(s.habitsDue > 0 || mission || s.tasksDone.length > 0) && !blank && (
          <div className="mt-5 flex flex-wrap gap-2">
            {s.habitsDue > 0 && (
              <Stamp className={s.habitsDone.length === s.habitsDue ? 'rotate-[-3deg] border-[#2f9e62]/60 text-[#2f9e62]' : 'rotate-[-2deg] border-[#8a7a62]/50 text-[#8a7a62]'}>
                🌿 {s.habitsDone.length}/{s.habitsDue} hábitos
              </Stamp>
            )}
            {mission && <Stamp className="rotate-[2deg] border-[#c0583f]/60 text-[#c0583f]">🎯 Misión cumplida</Stamp>}
            {s.tasksDone.length > 0 && (
              <Stamp className="rotate-[-1deg] border-[#5a6ab0]/50 text-[#5a6ab0]">
                ✓ {s.tasksDone.length} {s.tasksDone.length === 1 ? 'tarea' : 'tareas'}
              </Stamp>
            )}
          </div>
        )}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[#5a4630]/25 to-transparent" />
      <p className="pointer-events-none absolute bottom-3 left-0 right-0 text-center font-book text-[13px] italic text-[#8a7a62]">{number}</p>
    </div>
  )
}
