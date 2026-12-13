import { Flame, Trophy } from 'lucide-react'
import { Card, PageTitle } from '../../components/Card'
import { Heatmap } from '../../components/Heatmap'
import { formatDay } from '../../lib/date'
import { bestStreak, computeStreak } from '../../lib/stats'
import { useApp } from '../../state/AppContext'

/** Tú: tu racha de días entrando en la app y tu constancia. Nada más. */
export function YouView() {
  const { data, today } = useApp()
  const streak = computeStreak(data.visits, today)
  const best = Math.max(streak, bestStreak(data.visits))
  const total = Object.keys(data.visits).filter((d) => d <= today).length
  const message =
    streak >= 30 ? 'Esto ya es parte de ti. Imparable.' : streak >= 7 ? 'Más de una semana seguida. Sigue así.' : streak >= 2 ? 'Vas cogiendo ritmo. Vuelve mañana.' : 'Cada día cuenta. Vuelve mañana y empieza tu racha.'

  return (
    <>
      <PageTitle title="Tú" subtitle="Tu constancia, día a día." />
      <div className="mx-auto grid max-w-2xl gap-4">
        <section className="relative animate-fade-up overflow-hidden rounded-[28px] bg-gradient-to-br from-lavender via-lavender to-accent-deep p-6 text-white shadow-[0_20px_50px_-20px_var(--color-lavender)]">
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/15" />
          <div className="relative flex items-center gap-4">
            <div className="grid h-20 w-20 shrink-0 place-items-center rounded-[28px] bg-white/20 ring-1 ring-white/30">
              <Flame size={42} fill="currentColor" className={streak > 0 ? 'animate-flicker' : 'opacity-50'} />
            </div>
            <div className="min-w-0">
              <p className="text-[52px] font-extrabold leading-none tracking-tight tabular-nums">{streak}</p>
              <p className="text-[15px] font-semibold opacity-90">{streak === 1 ? 'día seguido' : 'días seguidos'} entrando</p>
            </div>
          </div>
          <p className="relative mt-4 text-[15px] font-bold">{message}</p>
          <div className="relative mt-4 grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-white/15 px-3 py-2.5 ring-1 ring-white/20">
              <p className="flex items-center gap-1.5 text-[20px] font-extrabold leading-none tabular-nums">
                <Trophy size={16} /> {best}
              </p>
              <p className="mt-1 text-[11px] font-semibold opacity-85">mejor racha</p>
            </div>
            <div className="rounded-2xl bg-white/15 px-3 py-2.5 ring-1 ring-white/20">
              <p className="text-[20px] font-extrabold leading-none tabular-nums">{total}</p>
              <p className="mt-1 text-[11px] font-semibold opacity-85">{total === 1 ? 'día en total' : 'días en total'}</p>
            </div>
          </div>
        </section>

        <Card eyebrow="CONSISTENCY" title="Tu constancia">
          <Heatmap
            today={today}
            weeks={20}
            value={(d) => (data.visits[d] ? 1 : 0)}
            title={(d) => `${formatDay(d, today)}: ${data.visits[d] ? 'entraste' : 'no entraste'}`}
            legend={
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-lavender" /> Días que entraste
              </span>
            }
          />
        </Card>
      </div>
    </>
  )
}
