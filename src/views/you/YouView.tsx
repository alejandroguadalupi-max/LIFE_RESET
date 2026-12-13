import { useState, type ReactNode } from 'react'
import { CalendarRange, Flame, Lightbulb, Lock, Medal, Trophy } from 'lucide-react'
import { Card, PageTitle } from '../../components/Card'
import { Heatmap } from '../../components/Heatmap'
import { badgeStates } from '../../lib/achievements'
import { MOODS } from '../../lib/areas'
import { diffDays, formatDay, formatShort } from '../../lib/date'
import { writtenDays } from '../../lib/daylog'
import { last7Review } from '../../lib/review'
import { bestStreak, computeStreak, habitRate, insights, totalHabitCompletions } from '../../lib/stats'
import { useApp } from '../../state/AppContext'
import { fmtMin } from '../dopamine/DopamineView'

/**
 * Tú: cómo vas de verdad. Solo datos reales, en el orden en que importan:
 * constancia → últimos 7 días → qué dicen tus datos → hábitos → logros.
 */
export function YouView() {
  return (
    <>
      <PageTitle title="Tú" subtitle="Cómo vas de verdad, con tus propios datos." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <ResetHero />
          <WeekCard />
          <ConsistencyCard />
        </div>
        <div className="space-y-4">
          <InsightsCard />
          <HabitsMonthCard />
          <BadgesCard />
        </div>
      </div>
    </>
  )
}

/* ---------- Racha y tu vida en números ---------- */

function ResetHero() {
  const { data, today } = useApp()
  const streak = computeStreak(data.activity, today)
  const best = Math.max(streak, bestStreak(data.activity))
  const first = Object.keys(data.activity)
    .filter((d) => data.activity[d] > 0)
    .sort()[0]
  const since = first ? diffDays(first, today) + 1 : 0
  const urges = Object.values(data.urges).reduce((s, n) => s + n, 0)
  const numbers: { emoji: string; value: number; label: string }[] = [
    { emoji: '🌿', value: totalHabitCompletions(data), label: 'hábitos cumplidos' },
    { emoji: '✍️', value: writtenDays(data, today).length, label: 'días escritos' },
    { emoji: '🧠', value: urges, label: 'impulsos vencidos' },
    { emoji: '🏆', value: data.lifeGoals.filter((g) => g.done).length, label: 'metas logradas' },
  ]

  return (
    <section className="relative animate-fade-up overflow-hidden rounded-[28px] bg-gradient-to-br from-lavender via-lavender to-accent-deep p-6 text-white shadow-[0_20px_50px_-20px_var(--color-lavender)]">
      <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/15" />
      <div className="relative flex items-center gap-4">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-3xl bg-white/20 ring-1 ring-white/30">
          <Flame size={34} fill="currentColor" className={streak > 0 ? 'animate-flicker' : 'opacity-50'} />
        </div>
        <div className="min-w-0">
          <p className="text-[40px] font-extrabold leading-none tracking-tight tabular-nums">{streak}</p>
          <p className="text-[14px] font-semibold opacity-90">{streak === 1 ? 'día seguido' : 'días seguidos'} haciendo algo por ti</p>
        </div>
      </div>
      <p className="relative mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] opacity-90">
        <span className="inline-flex items-center gap-1">
          <Trophy size={13} /> Mejor racha: <b>{best} {best === 1 ? 'día' : 'días'}</b>
        </span>
        {since > 0 && (
          <span className="inline-flex items-center gap-1">
            <CalendarRange size={13} /> Empezaste hace <b>{since} {since === 1 ? 'día' : 'días'}</b>
          </span>
        )}
      </p>
      <div className="relative mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {numbers.map((n) => (
          <div key={n.label} className="rounded-2xl bg-white/15 px-3 py-2.5 ring-1 ring-white/20">
            <p className="text-[20px] font-extrabold leading-none tabular-nums">
              <span className="mr-1 text-[15px]">{n.emoji}</span>
              {n.value}
            </p>
            <p className="mt-1 text-[11px] font-semibold opacity-85">{n.label}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

/* ---------- Últimos 7 días vs los 7 anteriores ---------- */

function WeekCard() {
  const { data, today } = useApp()
  const { cur, prev } = last7Review(data, today)
  const goal = data.settings.socialGoal

  /** Diferencia con los 7 días anteriores. `lowerIsBetter` para el tiempo en redes. */
  const delta = (a: number | null, b: number | null, unit = '', lowerIsBetter = false) => {
    if (a === null || b === null || prev.activeDays === 0) return null
    const d = Math.round(a - b)
    if (d === 0) return null
    const good = lowerIsBetter ? d < 0 : d > 0
    return (
      <span className={`ml-1.5 text-[11px] font-bold ${good ? 'text-mint-dark' : 'text-rose-500'}`}>
        {d > 0 ? '▲' : '▼'} {Math.abs(d)}
        {unit}
      </span>
    )
  }
  const pct = (x: number | null) => (x === null ? null : Math.round(x * 100))
  const mood = cur.moodAvg ? MOODS[Math.round(cur.moodAvg) - 1] : null

  const rows: { emoji: string; label: string; value: ReactNode; extra: ReactNode; hint?: string }[] = [
    { emoji: '🌿', label: 'Hábitos cumplidos', value: cur.habitRate === null ? '—' : `${pct(cur.habitRate)}%`, extra: delta(pct(cur.habitRate), pct(prev.habitRate), ' pts') },
    { emoji: '✅', label: 'Tareas terminadas', value: cur.tasksDone, extra: delta(cur.tasksDone, prev.tasksDone) },
    { emoji: '✍️', label: 'Días con diario', value: `${cur.diaryDays}/7`, extra: delta(cur.diaryDays, prev.diaryDays) },
    {
      emoji: '📱',
      label: 'Redes al día',
      value: cur.socialAvg === null ? '—' : fmtMin(Math.round(cur.socialAvg)),
      extra: delta(cur.socialAvg, prev.socialAvg, ' min', true),
      hint: cur.socialAvg === null ? 'Apúntalo en Dopamina' : cur.socialAvg <= goal ? `Dentro de tu límite (${fmtMin(goal)})` : `Por encima de tu límite (${fmtMin(goal)})`,
    },
    { emoji: '🧠', label: 'Impulsos vencidos', value: cur.urges, extra: delta(cur.urges, prev.urges) },
    { emoji: mood?.emoji ?? '🙂', label: 'Ánimo medio', value: mood?.label ?? '—', extra: null },
  ]

  return (
    <Card eyebrow="LAST 7 DAYS" title="Tus últimos 7 días">
      <p className="-mt-2 mb-2 text-[12px] text-muted">
        Del {formatShort(cur.days[0])} a hoy · {cur.activeDays}/7 días activos
        {cur.bestDay && (
          <>
            {' '}
            · tu mejor día, el <b className="text-ink">{cur.bestDay.label}</b>
          </>
        )}
      </p>
      <ul className="divide-y divide-black/[0.05]">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-3 py-2.5">
            <span className="text-lg">{r.emoji}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] text-ink">{r.label}</span>
              {r.hint && <span className="block text-[11px] text-muted">{r.hint}</span>}
            </span>
            <span className="shrink-0 text-[15px] font-bold tabular-nums text-ink">
              {r.value}
              {r.extra}
            </span>
          </li>
        ))}
      </ul>
      {prev.activeDays > 0 && <p className="mt-2 text-[11px] text-muted">Las flechas comparan con los 7 días anteriores.</p>}
    </Card>
  )
}

/* ---------- Constancia ---------- */

function ConsistencyCard() {
  const { data, today } = useApp()
  const max = Math.max(1, ...Object.values(data.activity))
  return (
    <Card eyebrow="CONSISTENCY" title="Tu constancia">
      <Heatmap today={today} weeks={17} value={(d) => (data.activity[d] ?? 0) / max} title={(d) => `${formatDay(d, today)}: ${data.activity[d] ?? 0} acciones`} />
      <p className="mt-3 text-[12px] text-muted">Cada cuadro es un día. Cuanto más intenso, más hiciste por ti: hábitos, tareas, diario, impulsos vencidos…</p>
    </Card>
  )
}

/* ---------- Lo que dicen tus datos ---------- */

function InsightsCard() {
  const { data, today } = useApp()
  const tips = insights(data, today)
  return (
    <Card eyebrow="INSIGHTS" title="Lo que dicen tus datos" icon={<Lightbulb size={19} />}>
      {tips.length === 0 ? (
        <p className="rounded-2xl bg-cream px-4 py-4 text-[13px] leading-relaxed text-muted">
          🔮 Usa LIFE RESET unos días y aquí aparecerán descubrimientos sobre ti: tus rachas, tu día más productivo, cómo influye tu ánimo en tus hábitos y si estás usando menos las redes.
        </p>
      ) : (
        <ul className="space-y-2">
          {tips.map((t) => (
            <li key={t.text} className="flex animate-fade-up gap-3 rounded-2xl bg-cream px-4 py-3 text-[14px] leading-snug text-ink">
              <span className="text-lg leading-none">{t.emoji}</span>
              <span>{t.text}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

/* ---------- Hábitos en 30 días ---------- */

function HabitsMonthCard() {
  const { data, today } = useApp()
  if (!data.habits.length) return null
  return (
    <Card eyebrow="LAST 30 DAYS" title="Tus hábitos en 30 días">
      <ul className="space-y-3">
        {data.habits
          .map((h) => ({ h, r: habitRate(data, h, today, 30) }))
          .sort((a, b) => b.r.rate - a.r.rate)
          .map(({ h, r }) => (
            <li key={h.id}>
              <div className="mb-1 flex items-center justify-between gap-2 text-[14px]">
                <span className="flex min-w-0 items-center gap-2 text-ink">
                  <span>{h.emoji}</span>
                  <span className="truncate">{h.name}</span>
                </span>
                <span className="shrink-0 text-[12px] tabular-nums text-muted">
                  {r.done}/{r.due} · <b className="text-ink">{Math.round(r.rate * 100)}%</b>
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-lilac/50">
                <div className={`h-full rounded-full transition-[width] duration-700 ${r.rate >= 0.8 ? 'bg-mint' : 'bg-lavender'}`} style={{ width: `${r.rate * 100}%` }} />
              </div>
            </li>
          ))}
      </ul>
    </Card>
  )
}

/* ---------- Logros ---------- */

function BadgesCard() {
  const { data, today } = useApp()
  const [all, setAll] = useState(false)
  const states = badgeStates(data, today)
  const unlocked = states.filter((b) => b.unlocked)
  // Los que tienes más cerca primero: así sabes a por cuál ir.
  const next = states.filter((b) => !b.unlocked).sort((a, b) => b.value / b.target - a.value / a.target)
  const shown = all ? [...next, ...unlocked] : next.slice(0, 3)

  return (
    <Card eyebrow="ACHIEVEMENTS" title="Logros" icon={<Medal size={19} />} right={<span className="text-[12px] font-bold tabular-nums text-muted">{unlocked.length}/{states.length}</span>}>
      {unlocked.length > 0 && !all && (
        <div className="-mt-1 mb-4 flex flex-wrap gap-1.5">
          {unlocked.map((b) => (
            <span key={b.id} title={`${b.title}: ${b.text}`} className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-lilac to-surface text-[22px] ring-1 ring-lavender/30">
              {b.emoji}
            </span>
          ))}
        </div>
      )}
      {!all && next.length > 0 && <p className="mb-2 text-[12px] font-bold text-muted">LOS TIENES CERCA</p>}
      <ul className="space-y-2">
        {shown.map((b) => (
          <li key={b.id} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${b.unlocked ? 'bg-gradient-to-r from-lilac to-surface' : 'bg-cream'}`}>
            <span className={`text-[26px] leading-none ${b.unlocked ? '' : 'opacity-40 grayscale'}`}>{b.emoji}</span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-[14px] font-bold text-ink">
                {b.title} {!b.unlocked && <Lock size={11} className="text-muted" />}
              </span>
              <span className="block text-[12px] text-muted">{b.text}</span>
              {!b.unlocked && b.target > 1 && (
                <span className="mt-1.5 flex items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.06]">
                    <span className="block h-full rounded-full bg-lavender" style={{ width: `${(b.value / b.target) * 100}%` }} />
                  </span>
                  <span className="text-[10px] font-semibold tabular-nums text-muted">
                    {b.value}/{b.target}
                  </span>
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      <button onClick={() => setAll(!all)} className="mt-3 w-full rounded-2xl py-2 text-[13px] font-bold text-lavender-dark transition hover:bg-lilac/50">
        {all ? 'Ver menos' : `Ver los ${states.length} logros`}
      </button>
    </Card>
  )
}
