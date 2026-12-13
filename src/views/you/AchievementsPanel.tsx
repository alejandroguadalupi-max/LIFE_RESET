import { Lock, Sparkles } from 'lucide-react'
import { Card } from '../../components/Card'
import { badgeStates, levelInfo, totalXp } from '../../lib/achievements'
import { formatShort } from '../../lib/date'
import { formatMoneyShort } from '../../lib/money'
import { lastWeekReview } from '../../lib/review'
import { MOODS } from '../../lib/areas'
import { useApp } from '../../state/AppContext'

/** Tarjeta de nivel: experiencia ganada con acciones reales. */
export function LevelCard() {
  const { data } = useApp()
  const info = levelInfo(totalXp(data))
  return (
    <section className="relative animate-fade-up overflow-hidden rounded-[28px] bg-gradient-to-br from-lavender via-lavender to-accent-deep p-6 text-white shadow-[0_20px_50px_-20px_var(--color-lavender)]">
      <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/15 blur-sm" />
      <div className="pointer-events-none absolute -bottom-20 -left-10 h-44 w-44 rounded-full bg-white/10" />
      <div className="relative flex items-center gap-4">
        <div className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-[24px] bg-white/20 ring-1 ring-white/30 backdrop-blur">
          <div className="text-center leading-none">
            <p className="text-[10px] font-bold tracking-[0.15em] opacity-80">NIVEL</p>
            <p className="text-[30px] font-extrabold tabular-nums">{info.level}</p>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold tracking-[0.18em] opacity-80">TU RANGO</p>
          <p className="text-[24px] font-extrabold leading-tight">{info.title}</p>
          <p className="text-[12px] opacity-85 tabular-nums">{info.xp.toLocaleString('es-ES')} XP</p>
        </div>
      </div>
      <div className="relative mt-5">
        <div className="h-2.5 overflow-hidden rounded-full bg-white/25">
          <div className="h-full rounded-full bg-white transition-[width] duration-700" style={{ width: `${Math.max(3, info.progress * 100)}%` }} />
        </div>
        <p className="mt-1.5 text-[12px] opacity-90">
          Te faltan <b>{info.toNext.toLocaleString('es-ES')} XP</b> para el nivel {info.level + 1}. Cada acción suma 10 XP y cada logro, 50.
        </p>
      </div>
    </section>
  )
}

/** Resumen de la semana pasada comparado con la anterior. */
export function WeekReviewCard() {
  const { data, today } = useApp()
  const { last, before } = lastWeekReview(data, today)
  if (last.activeDays === 0) return null

  const delta = (a: number | null, b: number | null, unit = '') => {
    if (a === null || b === null || b === 0) return null
    const d = Math.round(a - b)
    if (d === 0) return null
    return <span className={`ml-1 text-[11px] font-bold ${d > 0 ? 'text-mint-dark' : 'text-rose-500'}`}>{d > 0 ? '▲' : '▼'} {Math.abs(d)}{unit}</span>
  }
  const pct = (x: number | null) => (x === null ? null : Math.round(x * 100))
  const rows = [
    { emoji: '🌿', label: 'Hábitos cumplidos', value: last.habitRate === null ? '—' : `${pct(last.habitRate)}%`, extra: delta(pct(last.habitRate), pct(before.habitRate), ' pts') },
    { emoji: '✅', label: 'Tareas terminadas', value: last.tasksDone, extra: delta(last.tasksDone, before.tasksDone) },
    { emoji: '🎯', label: 'Propósitos cumplidos', value: last.intentionsDone, extra: delta(last.intentionsDone, before.intentionsDone) },
    { emoji: '🎧', label: 'Minutos de Focus', value: last.focusMin, extra: delta(last.focusMin, before.focusMin) },
    { emoji: '😴', label: 'Sueño medio', value: last.sleepAvg === null ? '—' : `${last.sleepAvg.toFixed(1).replace('.', ',')} h`, extra: null },
    { emoji: last.moodAvg ? MOODS[Math.round(last.moodAvg) - 1].emoji : '🙂', label: 'Ánimo medio', value: last.moodAvg === null ? '—' : MOODS[Math.round(last.moodAvg) - 1].label, extra: null },
    { emoji: '💸', label: 'Gastado', value: formatMoneyShort(last.spent), extra: null },
  ]

  return (
    <Card eyebrow="WEEKLY REVIEW" title="Tu semana pasada" icon={<Sparkles size={19} />}>
      <p className="-mt-2 mb-3 text-[12px] text-muted">
        Del {formatShort(last.days[0])} al {formatShort(last.days[last.days.length - 1])} · {last.activeDays}/7 días activos
        {last.bestDay && <> · tu mejor día fue el <b className="text-ink">{last.bestDay.label.toLowerCase()}</b></>}
      </p>
      <ul className="divide-y divide-black/[0.05]">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-3 py-2">
            <span className="text-lg">{r.emoji}</span>
            <span className="flex-1 text-[14px] text-ink">{r.label}</span>
            <span className="text-[15px] font-bold tabular-nums text-ink">
              {r.value}
              {r.extra}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

/** Todos los logros: conseguidos y por conseguir, con su progreso. */
export function AchievementsPanel() {
  const { data, today } = useApp()
  const states = badgeStates(data, today)
  const unlocked = states.filter((b) => b.unlocked).length

  return (
    <div className="space-y-4">
      <LevelCard />
      <Card eyebrow="ACHIEVEMENTS" title={`Logros · ${unlocked}/${states.length}`}>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {states
            .slice()
            .sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || b.value / b.target - a.value / a.target)
            .map((b) => (
              <div
                key={b.id}
                className={`relative rounded-2xl p-3 transition ${b.unlocked ? 'bg-gradient-to-br from-lilac to-surface ring-1 ring-lavender/30' : 'bg-cream'}`}
              >
                <div className={`text-[30px] leading-none ${b.unlocked ? '' : 'opacity-35 grayscale'}`}>{b.emoji}</div>
                {!b.unlocked && <Lock size={13} className="absolute right-3 top-3 text-muted" />}
                <p className={`mt-2 text-[13px] font-bold leading-tight ${b.unlocked ? 'text-ink' : 'text-ink/70'}`}>{b.title}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-muted">{b.text}</p>
                {!b.unlocked && b.target > 1 && (
                  <div className="mt-2">
                    <div className="h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
                      <div className="h-full rounded-full bg-lavender" style={{ width: `${(b.value / b.target) * 100}%` }} />
                    </div>
                    <p className="mt-1 text-[10px] font-semibold tabular-nums text-muted">
                      {b.value}/{b.target}
                    </p>
                  </div>
                )}
              </div>
            ))}
        </div>
      </Card>
    </div>
  )
}
