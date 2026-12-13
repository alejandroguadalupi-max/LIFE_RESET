import { Flame, Lightbulb, Trophy } from 'lucide-react'
import type { ReactNode } from 'react'
import { Card } from '../../components/Card'
import { Heatmap } from '../../components/Heatmap'
import { formatDay, fromKey, WEEKDAY_LETTERS, weekDays } from '../../lib/date'
import { formatMoneyShort } from '../../lib/money'
import { bestStreak, computeStreak, habitRate, insights, totalHabitCompletions } from '../../lib/stats'
import { useApp } from '../../state/AppContext'
import { LevelCard, WeekReviewCard } from './AchievementsPanel'

function Tile({ value, label, emoji }: { value: ReactNode; label: string; emoji: string }) {
  return (
    <div className="animate-fade-up rounded-2xl border border-black/[0.03] bg-surface p-3.5 shadow-[0_1px_2px_rgba(39,39,42,0.04)]">
      <p className="text-lg leading-none">{emoji}</p>
      <p className="mt-2 text-[22px] font-extrabold leading-none tabular-nums text-ink">{value}</p>
      <p className="mt-1 text-[12px] text-muted">{label}</p>
    </div>
  )
}

export function ProgressPanel() {
  const { data, today } = useApp()
  const streak = computeStreak(data.activity, today)
  const best = Math.max(streak, bestStreak(data.activity))
  const activeDays = Object.values(data.activity).filter((n) => n > 0).length
  const totalActions = Object.values(data.activity).reduce((a, b) => a + b, 0)
  const focusTotal = Object.values(data.focus).reduce((a, b) => a + b, 0)
  const saved = data.savings.reduce((a, s) => a + s.saved, 0)
  const tips = insights(data, today)

  const days = weekDays(today)
  const counts = days.map((d) => data.activity[d] ?? 0)
  const max = Math.max(1, ...counts)
  const maxActivity = Math.max(1, ...Object.values(data.activity))

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
      <div className="space-y-4">
        <LevelCard />
        {/* Racha */}
        <section className="relative animate-fade-up overflow-hidden rounded-[28px] bg-gradient-to-br from-[#FFE7D1] via-[#FFD9E6] to-[#E9DDFF] p-6 dark:from-[#3a2418] dark:via-[#3a1a2c] dark:to-[#221c3d]">
          <div className="flex items-center gap-4">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-3xl bg-white/70 text-orange-400 dark:bg-white/10 shadow-sm">
              <Flame size={34} fill="currentColor" className={streak > 0 ? 'animate-flicker' : 'opacity-40'} />
            </div>
            <div>
              <p className="text-[40px] font-extrabold leading-none tracking-tight text-ink tabular-nums">{streak}</p>
              <p className="text-[14px] font-semibold text-ink/70">{streak === 1 ? 'día de racha' : 'días de racha'}</p>
            </div>
          </div>
          <p className="mt-4 flex items-center gap-1.5 text-[13px] text-ink/70">
            <Trophy size={14} /> Mejor racha: <b className="text-ink">{best} {best === 1 ? 'día' : 'días'}</b>
          </p>
          <p className="mt-1 text-[12px] text-ink/60">Suma un día cada vez que haces al menos una cosa: un hábito, una tarea, escribir tu diario…</p>
        </section>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
          <Tile emoji="📅" value={activeDays} label="días activos" />
          <Tile emoji="⚡" value={totalActions} label="acciones totales" />
          <Tile emoji="🌿" value={totalHabitCompletions(data)} label="hábitos cumplidos" />
          <Tile emoji="🎧" value={focusTotal >= 60 ? `${Math.floor(focusTotal / 60)}h ${focusTotal % 60}m` : `${focusTotal}m`} label="de concentración" />
        </div>

        <Card eyebrow="THIS WEEK" title="Tu semana">
          <div className="flex h-32 items-end justify-between gap-2" role="img" aria-label={`Acciones por día esta semana: ${counts.join(', ')}`}>
            {days.map((d, i) => {
              const c = counts[i]
              const isToday = d === today
              return (
                <div key={d} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className={`text-[11px] font-semibold tabular-nums ${c > 0 ? 'text-lavender-dark' : 'text-transparent'}`}>{c}</span>
                  <div className="flex w-full max-w-9 flex-1 items-end overflow-hidden rounded-xl bg-lilac/40">
                    <div
                      className={`w-full rounded-xl transition-[height] duration-700 ease-out ${isToday ? 'bg-gradient-to-t from-lavender to-lavender-light' : 'bg-lavender-light'}`}
                      style={{ height: c > 0 ? `${Math.max(12, (c / max) * 100)}%` : '0%' }}
                    />
                  </div>
                  <span className={`text-[11px] font-bold ${isToday ? 'text-lavender-dark' : fromKey(d) > fromKey(today) ? 'text-muted/50' : 'text-muted'}`}>{WEEKDAY_LETTERS[i]}</span>
                </div>
              )
            })}
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <WeekReviewCard />
        <Card eyebrow="INSIGHTS" title="Descubrimientos" icon={<Lightbulb size={19} />}>
          {tips.length === 0 ? (
            <p className="rounded-2xl bg-cream px-4 py-4 text-[13px] leading-relaxed text-muted">
              🔮 Usa LIFE RESET unos días y aquí aparecerán descubrimientos sobre ti: tus mejores rachas, tu día más productivo, cómo influye tu ánimo en tus hábitos y en qué se te va el dinero.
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

        <Card eyebrow="CONSISTENCY" title="Tu constancia">
          <Heatmap
            today={today}
            weeks={17}
            value={(d) => {
              const a = data.activity[d] ?? 0
              return a / maxActivity
            }}
            title={(d) => `${formatDay(d, today)}: ${data.activity[d] ?? 0} acciones`}
          />
        </Card>

        {data.habits.length > 0 && (
          <Card eyebrow="LAST 30 DAYS" title="Hábitos en 30 días">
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
        )}

        {saved > 0 && (
          <p className="px-2 text-center text-[13px] text-muted">
            🐷 Llevas <b className="text-ink">{formatMoneyShort(saved)}</b> ahorrados en tus huchas.
          </p>
        )}
        <p className="px-2 text-center text-[11px] text-muted/80">Todo calculado con tus datos reales. Nada inventado.</p>
      </div>
    </div>
  )
}
