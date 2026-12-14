import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Send, X } from 'lucide-react'
import { useToast } from '../../components/ui'
import { MOODS } from '../../lib/areas'
import { fromKey } from '../../lib/date'
import { shareText, yearSummary, type YearSummary } from '../../lib/social'
import { wrappedYear, yearStats, type YearStats } from '../../lib/wrapped'
import { useApp } from '../../state/AppContext'
import { useCloud } from '../../state/CloudContext'

const fmt = (n: number) => n.toLocaleString('es-ES')

/** Año del resumen que toca enseñar (o el actual si se abre con ?resumen para verlo antes). */
function useWrappedYear() {
  const { today } = useApp()
  const preview = new URLSearchParams(window.location.search).has('resumen')
  return wrappedYear(today) ?? (preview ? Number(today.slice(0, 4)) : null)
}

/** Aviso para abrir el resumen: del 31 de diciembre al 31 de enero. */
export function WrappedBanner() {
  const year = useWrappedYear()
  const [open, setOpen] = useState(() => new URLSearchParams(window.location.search).has('resumen'))
  if (!year) return null
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="block w-full animate-fade-up overflow-hidden rounded-[28px] bg-[conic-gradient(at_top_left,#f472b6,#a78bfa,#60a5fa,#34d399,#f59e0b,#f472b6)] p-[3px] text-left"
      >
        <span className="block rounded-[25px] bg-[#14122e] p-5 text-white">
          <span className="block text-[13px] font-semibold text-white/70">Ya está aquí</span>
          <span className="mt-1 block text-[26px] font-extrabold leading-tight">Tu {year} en LIFE RESET</span>
          <span className="mt-1 block text-[14px] text-white/80">Todo lo que has hecho este año y cómo ha quedado tu liga. Toca para verlo.</span>
        </span>
      </button>
      {open && <Wrapped year={year} onClose={() => setOpen(false)} />}
    </>
  )
}

const BG = [
  'from-[#14122e] via-[#3b2a8a] to-[#7c3aed]',
  'from-[#0b1324] via-[#0f3a4a] to-[#0e7490]',
  'from-[#2a0a3d] via-[#6b1550] to-[#db2777]',
  'from-[#04170d] via-[#0d3d22] to-[#15803d]',
  'from-[#2a0e05] via-[#6b2a0c] to-[#ea580c]',
  'from-[#0b1736] via-[#16337a] to-[#2563eb]',
  'from-[#33053a] via-[#6b1373] to-[#a21caf]',
]

function Big({ top, n, bottom }: { top: string; n: ReactNode; bottom?: ReactNode }) {
  return (
    <div>
      <p className="text-[20px] font-bold text-white/80">{top}</p>
      <p className="mt-3 text-[84px] font-extrabold leading-none tracking-tight tabular-nums">{n}</p>
      {bottom && <div className="mt-4 text-[19px] font-semibold leading-snug text-white/90">{bottom}</div>}
    </div>
  )
}

function slidesFor(s: YearStats, g: YearSummary | null): ReactNode[] {
  const out: ReactNode[] = [
    <div key="intro">
      <p className="text-[20px] font-bold text-white/80">Tu año en LIFE RESET</p>
      <p className="mt-2 text-[96px] font-extrabold leading-none tracking-tight">{s.year}</p>
      <p className="mt-6 text-[19px] text-white/85">Vamos a ver lo que has hecho. Toca para seguir.</p>
    </div>,
    <Big key="days" top="Entraste" n={fmt(s.daysIn)} bottom={<>días este año.{s.bestStreak > 1 && <> Tu mejor racha: <b>{s.bestStreak} días seguidos</b>.</>}</>} />,
  ]
  if (s.habitChecks > 0)
    out.push(
      <Big
        key="habits"
        top="Cumpliste tus hábitos"
        n={fmt(s.habitChecks)}
        bottom={
          <>
            veces.
            {s.topHabit && (
              <>
                {' '}
                El que más: {s.topHabit.emoji} <b>{s.topHabit.name}</b>, {fmt(s.topHabit.times)} veces.
              </>
            )}
          </>
        }
      />,
    )
  if (s.tasksDone > 0) out.push(<Big key="tasks" top="Tachaste" n={fmt(s.tasksDone)} bottom="tareas de tu lista." />)
  if (s.diaryDays > 0) {
    const mood = s.topMood ? MOODS.find((m) => m.value === s.topMood) : null
    out.push(
      <Big
        key="diary"
        top="Escribiste tu diario"
        n={fmt(s.diaryDays)}
        bottom={
          <>
            días, {fmt(s.words)} palabras{s.photos > 0 && <> y {fmt(s.photos)} fotos</>}.
            {mood && (
              <>
                {' '}
                Tu ánimo más repetido: {mood.emoji} {mood.label.toLowerCase()}.
              </>
            )}
          </>
        }
      />,
    )
  }
  if (s.goalNotes > 0 || s.goalsAchieved.length > 0)
    out.push(
      <div key="goals">
        <p className="text-[20px] font-bold text-white/80">Tus metas</p>
        {s.goalsAchieved.length > 0 ? (
          <>
            <p className="mt-3 text-[64px] leading-none">🏁</p>
            <p className="mt-4 text-[30px] font-extrabold leading-tight">
              Conseguiste {s.goalsAchieved.length === 1 ? 'una meta' : `${s.goalsAchieved.length} metas`}
            </p>
            <ul className="mt-3 space-y-1 text-[18px] text-white/90">
              {s.goalsAchieved.slice(0, 4).map((t) => (
                <li key={t}>✓ {t}</li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-3 text-[84px] font-extrabold leading-none tabular-nums">{fmt(s.goalNotes)}</p>
        )}
        {s.goalNotes > 0 && <p className="mt-4 text-[19px] text-white/90">Apuntaste {fmt(s.goalNotes)} avances hacia lo que quieres conseguir.</p>}
      </div>,
    )
  if (g && g.days > 0) {
    out.push(
      <Big
        key="game"
        top="En tu liga sumaste"
        n={fmt(g.points)}
        bottom={
          <>
            puntos en {g.days} {g.days === 1 ? 'día' : 'días'}
            {g.missions > 0 && (
              <>
                {' '}
                y cumpliste <b>{g.missions} {g.missions === 1 ? 'misión' : 'misiones'}</b> en la vida real
              </>
            )}
            {g.best_day && (
              <>
                . Tu mejor día fue el {fromKey(g.best_day.day).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}, con {fmt(g.best_day.total)} puntos
              </>
            )}
            .
          </>
        }
      />,
    )
    for (const l of g.leagues) {
      out.push(
        <div key={`l-${l.name}`}>
          <p className="text-[20px] font-bold text-white/80">
            {l.emoji} {l.name}
          </p>
          <p className="mt-3 text-[96px] leading-none">{l.rank === 1 ? '🏆' : l.rank === 2 ? '🥈' : l.rank === 3 ? '🥉' : '💪'}</p>
          <p className="mt-4 text-[34px] font-extrabold leading-tight">{l.rank === 1 ? '¡Campeón de la liga!' : `Puesto ${l.rank} de ${l.members}`}</p>
          <p className="mt-2 text-[18px] text-white/85">{l.rank === 1 ? 'Nadie sumó más que tú este año.' : 'El año que viene, a por el primer puesto.'}</p>
        </div>,
      )
    }
  }
  out.push(
    <div key="end">
      <p className="text-[64px] leading-none">✨</p>
      <p className="mt-5 text-[34px] font-extrabold leading-[1.1]">Esto lo has hecho tú, día a día.</p>
      <p className="mt-3 text-[19px] text-white/85">A por {s.year + 1}. La liga vuelve a empezar de cero.</p>
    </div>,
  )
  return out
}

function shareSummary(s: YearStats, g: YearSummary | null) {
  const lines = [`Mi ${s.year} en LIFE RESET`, `📅 ${s.daysIn} días · mejor racha ${s.bestStreak}`]
  if (s.habitChecks) lines.push(`✅ ${fmt(s.habitChecks)} hábitos cumplidos`)
  if (s.diaryDays) lines.push(`✍️ ${s.diaryDays} días de diario`)
  if (s.goalsAchieved.length) lines.push(`🏁 ${s.goalsAchieved.length} ${s.goalsAchieved.length === 1 ? 'meta conseguida' : 'metas conseguidas'}`)
  if (g && g.days) lines.push(`🏆 ${fmt(g.points)} puntos en mi liga${g.missions ? ` y ${g.missions} misiones cumplidas` : ''}`)
  const champ = g?.leagues.find((l) => l.rank === 1)
  if (champ) lines.push(`🏆 Campeón de «${champ.name}»`)
  lines.push(`${window.location.origin}${window.location.pathname}`)
  return lines.join('\n')
}

export function Wrapped({ year, onClose }: { year: number; onClose: () => void }) {
  const { data } = useApp()
  const cloud = useCloud()
  const toast = useToast()
  const [game, setGame] = useState<YearSummary | null>(null)
  const [i, setI] = useState(0)
  const stats = yearStats(data, year)

  useEffect(() => {
    if (cloud.user) yearSummary(year).then(setGame).catch(() => {})
  }, [cloud.user, year])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight' || e.key === ' ') setI((x) => x + 1)
      if (e.key === 'ArrowLeft') setI((x) => Math.max(0, x - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  const slides = slidesFor(stats, game)
  const at = Math.min(i, slides.length - 1)
  const last = at === slides.length - 1

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Tu ${year} en LIFE RESET`}
      onClick={(e) => {
        const left = e.clientX < window.innerWidth * 0.3
        setI(left ? Math.max(0, at - 1) : Math.min(slides.length - 1, at + 1))
      }}
      className={`fixed inset-0 z-50 cursor-pointer select-none bg-gradient-to-br text-white transition-colors duration-500 ${BG[at % BG.length]}`}
    >
      <div className="mx-auto flex h-full max-w-md flex-col px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="flex items-center gap-3">
          <div className="flex flex-1 gap-1">
            {slides.map((_, k) => (
              <span key={k} className={`h-[3px] flex-1 rounded-full ${k <= at ? 'bg-white' : 'bg-white/25'}`} />
            ))}
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation()
              onClose()
            }}
            aria-label="Cerrar"
            className="grid h-9 w-9 place-items-center rounded-full bg-white/15"
          >
            <X size={18} />
          </button>
        </div>
        <div key={at} className="flex flex-1 animate-fade-up flex-col justify-center">
          {slides[at]}
        </div>
        {last ? (
          <button
            onClick={async (e) => {
              e.stopPropagation()
              const r = await shareText(shareSummary(stats, game))
              if (r === 'copied') toast({ emoji: '📋', message: 'Copiado. Pégalo donde quieras.' })
            }}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[17px] font-extrabold text-[#3b2a8a]"
          >
            <Send size={18} /> Compartir mi año
          </button>
        ) : (
          <p className="text-center text-[12px] font-semibold text-white/60">Toca para seguir</p>
        )}
      </div>
    </div>,
    document.body,
  )
}
