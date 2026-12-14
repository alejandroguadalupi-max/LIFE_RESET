import { Check, ChevronRight } from 'lucide-react'
import { useCelebrate } from '../../components/Confetti'
import { dayBase, habitPoints, missionFor, POINTS, socialPoints, STREAK_MIN } from '../../lib/missions'
import { multiplierFor, serverToday } from '../../lib/social'
import { useApp } from '../../state/AppContext'
import { useCloud } from '../../state/CloudContext'
import { dayInputs, useDayReport } from './dayReport'
import { useFriendsToday } from './friendsToday'

/** La misión del día: algo pequeño en la vida real. La misma para todo el mundo. */
export function MissionCard({ onLeague }: { onLeague?: () => void }) {
  const { data, today, actions } = useApp()
  const cloud = useCloud()
  const ft = useFriendsToday()
  const celebrate = useCelebrate()
  const m = missionFor(today)
  const done = data.missions[today] === m.id
  const inLeague = !!cloud.user && !!ft && ft.leagues > 0
  const friendsDone = ft?.friends.filter((f) => f.mission) ?? []

  const toggle = () => {
    if (!done) celebrate()
    actions.toggleMission(m.id)
  }

  return (
    <section
      className={`relative animate-fade-up overflow-hidden rounded-[28px] p-5 text-white shadow-[0_20px_44px_-24px_rgba(234,88,12,0.75)] ${
        done ? 'bg-gradient-to-br from-[#059669] via-[#10b981] to-[#34d399]' : 'bg-gradient-to-br from-[#f97316] via-[#f43f5e] to-[#db2777]'
      }`}
    >
      <span className="pointer-events-none absolute -right-4 -top-6 text-[110px] leading-none opacity-20">{m.emoji}</span>
      <p className="relative text-[12px] font-extrabold uppercase tracking-[0.14em] text-white/80">Misión de hoy</p>
      <h2 className="relative mt-1.5 pr-10 text-[21px] font-extrabold leading-tight">
        {m.emoji} {m.title}
      </h2>
      <p className="relative mt-1.5 text-[14px] leading-snug text-white/90">{m.hint}</p>
      {inLeague && friendsDone.length > 0 && (
        <p className="relative mt-2 text-[13px] font-semibold text-white/90">
          ✓ {friendsDone.slice(0, 3).map((f) => f.nickname).join(', ')}
          {friendsDone.length > 3 ? ` y ${friendsDone.length - 3} más` : ''} ya {friendsDone.length === 1 ? 'la ha cumplido' : 'la han cumplido'}
        </p>
      )}
      <div className="relative mt-4 flex items-center gap-2">
        <button
          onClick={toggle}
          aria-pressed={done}
          className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl text-[15px] font-extrabold transition active:scale-[0.98] ${
            done ? 'bg-white/20 text-white ring-1 ring-white/40' : 'bg-white text-[#e11d48]'
          }`}
        >
          {done ? (
            <>
              <Check size={18} strokeWidth={3} /> ¡Cumplida!
            </>
          ) : (
            'La he hecho'
          )}
        </button>
        {inLeague && (
          <span className="shrink-0 rounded-2xl bg-black/15 px-3 py-2 text-center text-[12px] font-bold leading-tight">
            +{POINTS.mission}
            <br />
            puntos
          </span>
        )}
      </div>
      {done && inLeague && ft && !ft.me.posted && onLeague && (
        <button onClick={onLeague} className="relative mt-2 flex w-full items-center justify-center gap-1 text-[13px] font-bold text-white/95 underline-offset-2 hover:underline">
          📸 Enséñaselo a tu liga con tu foto de hoy <ChevronRight size={15} />
        </button>
      )}
    </section>
  )
}

const SOCIAL_CHOICES = [
  { min: 30, label: '30 min o menos' },
  { min: 60, label: 'Hasta 1 h' },
  { min: 120, label: '1 a 2 h' },
  { min: 180, label: 'Más de 2 h' },
]

const bucketOf = (min: number | null) => (min === null ? null : min <= 30 ? 30 : min <= 60 ? 60 : min <= 120 ? 120 : 180)

/** Tus puntos de hoy en la liga, de dónde salen y qué te falta. */
export function DayPointsCard({ goHabits, goDiary }: { goHabits: () => void; goDiary: () => void }) {
  const { data, today, actions } = useApp()
  const report = useDayReport()
  const x = dayInputs(data, today)
  const base = dayBase(x)
  const before = report && report.day === serverToday() ? report.streak_before : 0
  const streak = base >= STREAK_MIN ? before + 1 : 0
  const mult = multiplierFor(streak)
  const total = Math.round(base * mult)
  const m = missionFor(today)
  const hp = habitPoints(x.habitsDone, x.habitsDue)
  const social = bucketOf(x.social)

  const rows = [
    {
      key: 'habits',
      emoji: '🌿',
      title: 'Hábitos',
      sub: x.habitsDue ? `${x.habitsDone} de ${x.habitsDue} hechos${x.habitsDue < 3 ? ' · con menos de 3 no llegas al máximo' : ''}` : 'Hoy no te toca ninguno',
      pts: hp,
      max: POINTS.habits,
      onClick: goHabits,
    },
    {
      key: 'mission',
      emoji: m.emoji,
      title: 'Misión del día',
      sub: m.title,
      pts: x.mission ? POINTS.mission : 0,
      max: POINTS.mission,
      onClick: () => actions.toggleMission(m.id),
      check: true,
    },
    {
      key: 'diary',
      emoji: '✍️',
      title: 'Diario',
      sub: x.diary ? 'Escrito hoy' : 'Escribe cómo ha ido tu día',
      pts: x.diary ? POINTS.diary : 0,
      max: POINTS.diary,
      onClick: goDiary,
    },
  ]

  return (
    <section className="animate-fade-up overflow-hidden rounded-[28px] bg-surface ring-1 ring-black/[0.05]">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#14122e] via-[#3b2a8a] to-[#7c3aed] px-5 pb-5 pt-5 text-white">
        <span className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[#f43f8e]/40 blur-3xl" />
        <p className="relative text-[13px] font-bold text-white/75">Tus puntos de hoy</p>
        <div className="relative mt-1 flex items-end gap-3">
          <p className="text-[52px] font-extrabold leading-none tabular-nums">{total}</p>
          {mult > 1 && <span className="mb-1.5 rounded-full bg-[#fbbf24] px-2.5 py-1 text-[13px] font-extrabold text-[#451a03]">×{String(mult).replace('.', ',')}</span>}
        </div>
        <p className="relative mt-2 text-[13px] leading-snug text-white/85">
          {base >= STREAK_MIN
            ? `🔥 Hoy cuenta para tu racha: ${streak} ${streak === 1 ? 'día' : 'días seguidos'}.${streak < 3 ? ' A los 3 días, ×1,2.' : streak < 7 ? ' A los 7, ×1,5.' : streak < 30 ? ' A los 30, ×2.' : ''}`
            : `Te faltan ${STREAK_MIN - base} puntos para que hoy cuente en tu racha${before > 0 ? ` (llevas ${before} ${before === 1 ? 'día' : 'días'})` : ''}.`}
        </p>
        <div className="relative mt-3 h-2 overflow-hidden rounded-full bg-white/15">
          <div className="h-full rounded-full bg-gradient-to-r from-[#fbbf24] to-[#f43f8e] transition-all duration-500" style={{ width: `${Math.min(100, base)}%` }} />
        </div>
      </div>

      <ul className="divide-y divide-black/[0.05] px-2 py-1">
        {rows.map((r) => (
          <li key={r.key}>
            <button onClick={r.onClick} className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-cream">
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-[22px] ${r.pts >= r.max ? 'bg-mint-soft' : 'bg-cream'}`}>{r.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold text-ink">{r.title}</span>
                <span className="block truncate text-[12px] text-muted">{r.sub}</span>
              </span>
              {r.check ? (
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${r.pts ? 'bg-mint text-white' : 'border-2 border-black/15'}`}>{r.pts > 0 && <Check size={16} strokeWidth={3} />}</span>
              ) : null}
              <span className={`w-14 shrink-0 text-right text-[15px] font-extrabold tabular-nums ${r.pts >= r.max ? 'text-mint-dark' : 'text-ink'}`}>
                {r.pts}
                <span className="text-[11px] font-semibold text-muted">/{r.max}</span>
              </span>
            </button>
          </li>
        ))}
        <li className="px-3 py-3">
          <div className="flex items-center gap-3">
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-[22px] ${socialPoints(x.social) >= POINTS.social ? 'bg-mint-soft' : 'bg-cream'}`}>📵</span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold text-ink">Redes sociales hoy</span>
              <span className="block text-[12px] text-muted">Míralo en el tiempo de uso de tu móvil</span>
            </span>
            <span className={`w-14 shrink-0 text-right text-[15px] font-extrabold tabular-nums ${socialPoints(x.social) >= POINTS.social ? 'text-mint-dark' : 'text-ink'}`}>
              {socialPoints(x.social)}
              <span className="text-[11px] font-semibold text-muted">/{POINTS.social}</span>
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-4 gap-1.5">
            {SOCIAL_CHOICES.map((c) => (
              <button
                key={c.min}
                onClick={() => actions.setSocial(social === c.min ? null : c.min)}
                aria-pressed={social === c.min}
                className={`rounded-xl px-1 py-2 text-[12px] font-bold leading-tight transition ${social === c.min ? 'bg-ink text-cream' : 'bg-cream text-ink hover:bg-lilac/60'}`}
              >
                {c.label}
                <span className={`block text-[11px] font-semibold ${social === c.min ? 'text-cream/70' : 'text-muted'}`}>+{socialPoints(c.min)}</span>
              </button>
            ))}
          </div>
        </li>
      </ul>
      <p className="px-5 pb-4 text-[12px] leading-snug text-muted">Va de honor: tus amigos confían en que lo que marcas es verdad 🤝. El día se cierra a medianoche.</p>
    </section>
  )
}
