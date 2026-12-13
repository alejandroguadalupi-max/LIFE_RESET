import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Card } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { addDays, formatShort } from '../../lib/date'
import { habitDay, isDone, isDue } from '../../lib/stats'
import type { AppData, DateKey, Habit } from '../../lib/types'
import { useApp } from '../../state/AppContext'

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
const pad = (n: number) => String(n).padStart(2, '0')
const daysIn = (y: number, m: number) => new Date(y, m + 1, 0).getDate()

type DotState = 'done' | 'missed' | 'rest' | 'future' | 'none'

/**
 * Historial completo: un círculo por cada día del año.
 * Relleno = hecho · aro = tocaba y no se hizo · punto tenue = no tocaba / aún no existía.
 */
export function HistoryPanel() {
  const { data, today } = useApp()
  const thisYear = Number(today.slice(0, 4))
  const firstYear = useMemo(() => {
    const starts = data.habits.map((h) => Number(h.createdOn.slice(0, 4)))
    const logged = Object.keys(data.habitLog).map((d) => Number(d.slice(0, 4)))
    return Math.min(thisYear, ...starts, ...logged)
  }, [data.habits, data.habitLog, thisYear])
  const [year, setYear] = useState(thisYear)

  if (data.habits.length === 0) {
    return (
      <Card>
        <EmptyState icon={<span>🌱</span>} title="Aún no hay historial" text="Crea un hábito y cada día que lo cumplas se llenará un círculo." />
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => setYear(year - 1)} disabled={year <= firstYear} aria-label="Año anterior" className="grid h-10 w-10 place-items-center rounded-full bg-surface text-ink shadow-sm transition hover:bg-lilac/60 disabled:opacity-30">
          <ChevronLeft size={18} />
        </button>
        <p className="text-[20px] font-extrabold tabular-nums text-ink">{year}</p>
        <button onClick={() => setYear(year + 1)} disabled={year >= thisYear} aria-label="Año siguiente" className="grid h-10 w-10 place-items-center rounded-full bg-surface text-ink shadow-sm transition hover:bg-lilac/60 disabled:opacity-30">
          <ChevronRight size={18} />
        </button>
      </div>

      <Legend />
      <AllHabitsYear data={data} year={year} today={today} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {data.habits.map((h) => (
          <HabitYear key={h.id} data={data} habit={h} year={year} today={today} />
        ))}
      </div>
    </div>
  )
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-semibold text-muted">
      <span className="flex items-center gap-1.5"><span className="w-[11px]"><Dot state="done" /></span> Hecho</span>
      <span className="flex items-center gap-1.5"><span className="w-[11px]"><Dot state="missed" /></span> No hecho</span>
      <span className="flex items-center gap-1.5"><span className="w-[11px]"><Dot state="rest" /></span> No tocaba</span>
    </div>
  )
}

function Dot({ state, intensity = 1, title }: { state: DotState; intensity?: number; title?: string }) {
  const base = 'block aspect-square w-full max-w-[11px] rounded-full'
  if (state === 'done')
    return <span title={title} className={`${base} bg-lavender`} style={intensity < 1 ? { opacity: 0.3 + intensity * 0.7 } : undefined} />
  if (state === 'missed') return <span title={title} className={`${base} ring-[1.5px] ring-inset ring-lavender/45`} />
  if (state === 'rest') return <span title={title} className={`${base} scale-50 bg-black/15`} />
  if (state === 'future') return <span className={`${base} scale-50 bg-black/[0.06]`} />
  return <span className={base} />
}

/** Rejilla: 12 filas (meses) × 31 columnas (días). */
function YearGrid({ year, cell }: { year: number; cell: (day: DateKey) => { state: DotState; intensity?: number; title?: string } }) {
  return (
    <div className="space-y-[5px]">
      {MONTHS.map((label, m) => {
        const n = daysIn(year, m)
        return (
          <div key={label} className="flex items-center gap-2">
            <span className="w-7 shrink-0 text-[10px] font-bold text-muted">{label}</span>
            <div className="grid flex-1 grid-cols-[repeat(31,minmax(0,1fr))] place-items-center gap-[2px]">
              {Array.from({ length: 31 }, (_, i) => {
                if (i >= n) return <Dot key={i} state="none" />
                const day = `${year}-${pad(m + 1)}-${pad(i + 1)}`
                const c = cell(day)
                return <Dot key={i} {...c} />
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function AllHabitsYear({ data, year, today }: { data: AppData; year: number; today: DateKey }) {
  const stats = useMemo(() => {
    let perfect = 0
    let done = 0
    let due = 0
    for (let d = `${year}-01-01`; d <= `${year}-12-31` && d <= today; d = addDays(d, 1)) {
      const r = habitDay(data, d)
      due += r.due
      done += r.done
      if (r.due && r.done === r.due) perfect++
    }
    return { perfect, done, rate: due ? Math.round((done / due) * 100) : 0 }
  }, [data, year, today])

  return (
    <Card eyebrow="ALL HABITS" title="Todos tus hábitos">
      <div className="mb-4 grid grid-cols-3 gap-2 text-center">
        <Stat value={stats.done} label="completados" />
        <Stat value={`${stats.rate}%`} label="cumplimiento" />
        <Stat value={stats.perfect} label="días perfectos" />
      </div>
      <YearGrid
        year={year}
        cell={(day) => {
          if (day > today) return { state: 'future' }
          const r = habitDay(data, day)
          if (!r.due) return { state: 'rest', title: formatShort(day) }
          if (!r.done) return { state: 'missed', title: `${formatShort(day)}: 0/${r.due}` }
          return { state: 'done', intensity: r.done / r.due, title: `${formatShort(day)}: ${r.done}/${r.due}` }
        }}
      />
      <p className="mt-3 text-center text-[11px] text-muted">Cuanto más intenso el círculo, más hábitos cumpliste ese día.</p>
    </Card>
  )
}

function HabitYear({ data, habit, year, today }: { data: AppData; habit: Habit; year: number; today: DateKey }) {
  const stats = useMemo(() => {
    let done = 0
    let due = 0
    let best = 0
    let run = 0
    for (let d = `${year}-01-01`; d <= `${year}-12-31` && d <= today; d = addDays(d, 1)) {
      if (!isDue(habit, d)) continue
      if (isDone(data, habit, d)) {
        done++
        best = Math.max(best, ++run)
      } else if (d !== today) run = 0
      if (d !== today || isDone(data, habit, d)) due++
    }
    return { done, best, rate: due ? Math.round((done / due) * 100) : 0 }
  }, [data, habit, year, today])

  return (
    <Card>
      <header className="mb-3 flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-lilac text-xl">{habit.emoji}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold text-ink">{habit.name}</p>
          <p className="text-[12px] text-muted">
            {stats.done} días · {stats.rate}% · mejor racha {stats.best}
          </p>
        </div>
      </header>
      <YearGrid
        year={year}
        cell={(day) => {
          if (day > today) return { state: 'future' }
          if (!isDue(habit, day)) return { state: 'rest' }
          if (isDone(data, habit, day)) return { state: 'done', title: `${formatShort(day)} ✓` }
          return { state: day === today ? 'future' : 'missed', title: formatShort(day) }
        }}
      />
    </Card>
  )
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="rounded-2xl bg-cream px-2 py-2.5">
      <p className="text-[18px] font-extrabold tabular-nums text-ink">{value}</p>
      <p className="text-[11px] text-muted">{label}</p>
    </div>
  )
}
