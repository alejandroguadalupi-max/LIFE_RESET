import { useEffect, useRef, useState } from 'react'
import { CalendarHeart, Flame, MoreHorizontal, Plus, Sparkles } from 'lucide-react'
import { Card } from '../../components/Card'
import { EmptyState } from '../../components/EmptyState'
import { CheckCircle } from '../../components/ItemRow'
import { ProgressBar } from '../../components/ProgressBar'
import { Ring } from '../../components/Ring'
import { Button } from '../../components/ui'
import { formatLongDate, fromKey, greeting } from '../../lib/date'
import { upcomingEvents, yearsOn } from '../../lib/review'
import { computeStreak, dayScore, dueHabits, habitStreak, isDone } from '../../lib/stats'
import type { Habit } from '../../lib/types'
import type { TabId } from '../../components/layout/tabs'
import { useApp } from '../../state/AppContext'
import { StoryTeaser } from '../dopamine/DopamineView'
import { HabitSheet } from '../habits/HabitSheet'
import { useHabitToggle } from '../habits/useHabitToggle'
import { TasksPanel } from './TasksPanel'
import { useCloud } from '../../state/CloudContext'
import { WrappedBanner } from '../league/Wrapped'
import { useFriendsToday } from '../league/friendsToday'
import { Avatar } from '../league/Avatar'
import { MissionCard } from '../league/DayPoints'

export function TodayView({ go }: { go: (tab: TabId) => void }) {
  return (
    <>
      <Greeting />
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <WrappedBanner />
          <DayScoreCard />
          <MissionCard onLeague={() => go('liga')} />
          <div id="habitos-hoy" className="scroll-mt-20">
            <HabitsTasksCard onManage={() => go('habitos')} />
          </div>
        </div>
        <div className="space-y-4">
          <GameTeaser onOpen={() => go('liga')} />
          <StoryTeaser onOpen={() => go('dopamina')} />
          <UpcomingCard onOpen={() => go('metas')} />
        </div>
      </div>
    </>
  )
}

/** Lo que ha hecho hoy tu liga. Sin cuenta, invita a la liga. */
function GameTeaser({ onOpen }: { onOpen: () => void }) {
  const cloud = useCloud()
  if (cloud.user) return <LeagueToday onOpen={onOpen} />
  if (!cloud.enabled) return null
  return (
    <button
      onClick={onOpen}
      className="relative block w-full animate-fade-up overflow-hidden rounded-[28px] bg-gradient-to-br from-[#1e1b4b] via-[#3b2a8a] to-[#7c3aed] p-5 text-left text-white shadow-[0_20px_50px_-24px_rgba(59,42,138,0.9)]"
    >
      <span className="pointer-events-none absolute -right-8 -top-8 h-36 w-36 rounded-full bg-[#f43f8e]/40 blur-3xl" />
      <span className="relative block text-[20px] font-extrabold leading-tight">Compite con tus amigos</span>
      <span className="relative mt-1.5 block text-[14px] leading-snug text-white/85">
        Sumad puntos cada día con vuestros hábitos, la misión del día y usando menos las redes. 📸 Cada uno sube su foto del día. 🏆 Gana quien más sume hasta el 31 de diciembre.
      </span>
      <span className="relative mt-4 inline-block rounded-full bg-white px-4 py-2 text-[14px] font-extrabold text-[#3b2a8a]">Crear mi liga</span>
    </button>
  )
}

/** Quién de tu liga ha sumado hoy, quién ha subido foto y cómo vas tú. */
function LeagueToday({ onOpen }: { onOpen: () => void }) {
  const ft = useFriendsToday()
  if (!ft) return null
  if (ft.leagues === 0) {
    return (
      <button onClick={onOpen} className="flex w-full animate-fade-up items-center gap-4 rounded-[24px] bg-surface p-4 text-left ring-1 ring-black/[0.05]">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#ff7a59] to-[#f43f8e] text-[24px]">👥</span>
        <span className="min-w-0">
          <span className="block text-[16px] font-extrabold text-ink">Crea tu liga</span>
          <span className="block text-[13px] text-muted">Invita a tus amigos y competid viviendo mejor.</span>
        </span>
      </button>
    )
  }
  const people = [{ nickname: 'Tú', me: true, ...ft.me }, ...ft.friends.map((f) => ({ ...f, me: false }))].sort((a, b) => b.points - a.points)
  const rank = 1 + people.filter((p) => p.points > ft.me.points).length
  const posted = ft.friends.filter((f) => f.posted).length
  const reactions = ft.reactions
  return (
    <section className="animate-fade-up rounded-[28px] bg-surface p-5 ring-1 ring-black/[0.05]">
      <button onClick={onOpen} className="flex w-full items-baseline justify-between gap-3 text-left">
        <h2 className="text-[18px] font-extrabold text-ink">Tu liga hoy</h2>
        <p className="text-[13px] font-semibold text-muted">
          {ft.me.points > 0 ? (
            <>
              <b className="text-ink">{ft.me.points} pts</b> · vas {rank}.º de {people.length}
            </>
          ) : (
            'Aún no has sumado'
          )}
        </p>
      </button>
      <div className="-mx-5 mt-3 flex gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {people.map((p, i) => (
          <button key={i} onClick={onOpen} className="w-[60px] shrink-0 text-center">
            <span className={`relative mx-auto block h-[60px] w-[60px] rounded-full p-[3px] ${p.posted ? 'bg-gradient-to-tr from-[#fbbf24] via-[#f43f5e] to-[#a855f7]' : 'bg-black/10'}`}>
              <span className="block h-full w-full rounded-full bg-surface p-[2px]">
                <Avatar name={p.nickname} path={p.avatar} size={50} />
              </span>
              {p.mission && <span className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full bg-surface text-[13px] shadow">🎯</span>}
            </span>
            <span className="mt-1 block truncate text-[12px] font-semibold text-ink">{p.nickname}</span>
            <span className={`block text-[11px] font-bold tabular-nums ${p.points ? 'text-lavender-dark' : 'text-muted'}`}>{p.points} pts</span>
          </button>
        ))}
      </div>
      {reactions.length > 0 && (
        <button onClick={onOpen} className="mt-3 flex w-full items-center gap-2 rounded-2xl bg-cream px-3 py-2.5 text-left">
          <span className="text-[20px]">{reactions[0].emoji}</span>
          <span className="min-w-0 text-[13px] text-ink">
            <b>{reactions.slice(0, 2).map((r) => r.nickname).join(' y ')}</b>
            {reactions.length > 2 ? ` y ${reactions.length - 2} más` : ''} {reactions.length === 1 ? 'ha reaccionado' : 'han reaccionado'} a tu foto
          </span>
        </button>
      )}
      {!ft.me.posted && (
        <button
          onClick={onOpen}
          className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-gradient-to-r from-[#ff7a59] via-[#f43f8e] to-[#a855f7] px-4 py-3 text-left text-white shadow-[0_12px_26px_-14px_rgba(244,63,142,0.8)]"
        >
          <span className="text-[24px]">📸</span>
          <span className="min-w-0">
            <span className="block text-[15px] font-extrabold">Sube tu foto del día</span>
            <span className="block text-[12px] text-white/90">
              {posted > 0 ? `${posted} ${posted === 1 ? 'amigo ya ha subido la suya' : 'amigos ya han subido la suya'}. Sube la tuya para verlas.` : 'Las de tus amigos solo se ven si subes la tuya.'}
            </span>
          </span>
        </button>
      )}
    </section>
  )
}

/* ---------- Cabecera ---------- */

function Greeting() {
  const { data, now } = useApp()
  const name = data.settings.userName
  return (
    <header className="animate-fade-up">
      <p className="text-[13px] font-medium text-muted">{formatLongDate(now)}</p>
      <h1 className="mt-1 text-[30px] font-extrabold leading-tight tracking-tight text-ink sm:text-[36px]">
        {greeting(now)}
        {name && (
          <>
            , <span className="text-lavender-dark">{name}</span>
          </>
        )}
      </h1>
    </header>
  )
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)

/** Fechas importantes de esta semana (las más lejanas solo están en el calendario). */
function UpcomingCard({ onOpen }: { onOpen: () => void }) {
  const { data, today } = useApp()
  const soon = upcomingEvents(data, today).filter((x) => x.daysLeft <= 7)
  if (!soon.length) return null
  return (
    <Card title="Esta semana" icon={<CalendarHeart size={19} />}>
      <ul className="-mx-2 space-y-1">
        {soon.map(({ event, next, daysLeft }) => {
          const d = fromKey(next)
          const years = event.yearly ? yearsOn(event, next) : 0
          return (
            <li key={event.id}>
              <button onClick={onOpen} className="flex w-full items-center gap-3.5 rounded-2xl px-2 py-2 text-left transition hover:bg-cream">
                <span className="w-12 shrink-0 overflow-hidden rounded-xl bg-surface text-center shadow-[0_2px_8px_-3px_rgba(0,0,0,0.18)] ring-1 ring-black/[0.06]">
                  <span className="block bg-gradient-to-r from-lavender to-accent-deep py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    {d.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '')}
                  </span>
                  <span className="block py-1 text-[20px] font-extrabold leading-none text-ink tabular-nums">{d.getDate()}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold text-ink">
                    {event.emoji} {event.title}
                  </span>
                  <span className="block text-[12px] text-muted">
                    {cap(d.toLocaleDateString('es-ES', { weekday: 'long' }))}
                    {years > 0 && ` · cumple ${years}`}
                  </span>
                </span>
                <span className={`shrink-0 text-right ${daysLeft <= 1 ? 'text-accent-deep' : 'text-ink'}`}>
                  {daysLeft === 0 ? (
                    <span className="text-[13px] font-extrabold">¡Hoy!</span>
                  ) : (
                    <>
                      <span className="block text-[20px] font-extrabold leading-none tabular-nums">{daysLeft}</span>
                      <span className="block text-[11px] font-semibold text-muted">{daysLeft === 1 ? 'día' : 'días'}</span>
                    </>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

/* ---------- Puntuación del día ---------- */

function DayScoreCard() {
  const { data, today } = useApp()
  const { score, parts } = dayScore(data, today)
  const streak = computeStreak(data.visits, today)
  const pct = Math.round(score * 100)
  const message =
    pct === 100 ? 'Día completo.' : pct >= 75 ? 'Ya casi está.' : pct >= 40 ? 'Vas bien.' : pct > 0 ? 'Buen comienzo.' : 'Todavía no has marcado nada hoy.'

  return (
    <section className="relative animate-fade-up overflow-hidden rounded-[28px] bg-gradient-to-br from-accent-deep via-lavender-dark to-lavender p-5 text-white shadow-[0_22px_50px_-26px_var(--color-accent-deep)] sm:p-6">
      <div className="pointer-events-none absolute -right-12 -top-14 h-48 w-48 rounded-full bg-white/20 blur-2xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-[#f43f8e]/25 blur-3xl" />
      <div className="relative flex items-center gap-5">
        <Ring value={score} size={124} stroke={13} track="rgba(255,255,255,0.22)" color="#ffffff">
          <div className="text-center">
            <p className="text-[34px] font-extrabold leading-none tracking-tight tabular-nums">{pct}%</p>
            <p className="mt-0.5 text-[11px] font-semibold text-white/75">tu día</p>
          </div>
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-extrabold leading-snug">{message}</p>
          {streak > 0 && (
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[12px] font-bold backdrop-blur">
              <Flame size={13} fill="#fdba74" className="text-orange-300" /> {streak} {streak === 1 ? 'día' : 'días'} de racha
            </span>
          )}
        </div>
      </div>
      <div className={`relative mt-5 grid gap-2 ${parts.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {parts.map((p) => {
          const complete = p.done >= p.total
          return (
            <div key={p.key} className={`rounded-2xl px-3 py-2.5 transition-colors ${complete ? 'bg-white text-[#27272a]' : 'bg-white/15'}`}>
              <p className={`text-[11px] font-semibold ${complete ? 'text-[#2f9e62]' : 'text-white/75'}`}>{p.label}</p>
              <p className="text-[15px] font-bold tabular-nums">{p.key === 'diary' ? (complete ? '✍️ Hecho' : '—') : `${p.done}/${p.total}`}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}

/* ---------- Hábitos y tareas: una tarjeta, se desliza de una a otra ---------- */

function HabitsTasksCard({ onManage }: { onManage: () => void }) {
  const { data, today } = useApp()
  const track = useRef<HTMLDivElement>(null)
  const panes = useRef<(HTMLDivElement | null)[]>([])
  const [page, setPage] = useState(0)
  const [height, setHeight] = useState<number>()
  const due = dueHabits(data, today)
  const habitsDone = due.filter((h) => isDone(data, h, today)).length
  const pending = data.tasks.filter((t) => !t.done).length

  // La tarjeta toma la altura de la página visible (sin huecos al cambiar).
  useEffect(() => {
    const el = panes.current[page]
    if (!el) return
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [page])

  const goTo = (i: number) => {
    const el = track.current
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' })
    setPage(i)
  }

  const tabs = [
    { label: 'Hábitos diarios', badge: due.length ? `${habitsDone}/${due.length}` : '', ok: due.length > 0 && habitsDone === due.length },
    { label: 'Tareas de hoy', badge: data.tasks.length ? (pending ? String(pending) : '✓') : '', ok: data.tasks.length > 0 && pending === 0 },
  ]

  return (
    <section className="animate-fade-up overflow-hidden rounded-[28px] border border-black/[0.04] bg-surface pt-4 shadow-[0_1px_2px_rgba(39,39,42,0.04),0_8px_24px_-12px_rgba(39,39,42,0.08)]">
      <div className="mx-4 flex rounded-2xl bg-cream p-1" role="tablist">
        {tabs.map((t, i) => (
          <button
            key={t.label}
            role="tab"
            aria-label={t.label}
            aria-selected={page === i}
            onClick={() => goTo(i)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-[14px] font-bold transition ${page === i ? 'bg-surface text-ink shadow-sm' : 'text-muted'}`}
          >
            {t.label}
            {t.badge && (
              <span className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${t.ok ? 'bg-mint-soft text-mint-dark' : 'bg-lilac text-lavender-dark'}`}>{t.badge}</span>
            )}
          </button>
        ))}
      </div>
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget
          const p = Math.round(el.scrollLeft / el.clientWidth)
          if (p !== page) setPage(p)
        }}
        className="flex snap-x snap-mandatory items-start overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ height, transition: 'height 0.25s ease' }}
      >
        <div ref={(el) => void (panes.current[0] = el)} className="w-full shrink-0 snap-start px-5 pb-5 pt-4">
          <HabitsPanel onManage={onManage} />
        </div>
        <div ref={(el) => void (panes.current[1] = el)} className="w-full shrink-0 snap-start px-5 pb-5 pt-4">
          <TasksPanel />
        </div>
      </div>
      <div className="-mt-2 flex justify-center gap-1.5 pb-3" aria-hidden>
        {[0, 1].map((i) => (
          <span key={i} className={`h-1.5 rounded-full transition-all ${page === i ? 'w-5 bg-lavender' : 'w-1.5 bg-black/15'}`} />
        ))}
      </div>
    </section>
  )
}

function HabitsPanel({ onManage }: { onManage: () => void }) {
  const { data, today } = useApp()
  const toggle = useHabitToggle()
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Habit | null>(null)
  const due = dueHabits(data, today)
  const done = due.filter((h) => isDone(data, h, today)).length

  return (
    <div>
      {due.length > 0 && (
        <div className="mb-3">
          <ProgressBar value={done / due.length} label="Hábitos completados hoy" />
        </div>
      )}
      {due.length === 0 ? (
        <EmptyState icon={<Sparkles size={20} />} title="Crea tu primer hábito" text="Algo pequeño que quieras hacer todos los días." />
      ) : (
        <ul className="-mx-2">
          {due.map((h) => (
            <HabitRow key={h.id} habit={h} done={isDone(data, h, today)} streak={habitStreak(data, h, today)} onToggle={() => toggle(h)} onEdit={() => setEditing(h)} />
          ))}
        </ul>
      )}
      <div className="mt-3 flex gap-2">
        <Button variant="ghost" className="h-11 flex-1 text-[14px]" onClick={() => setCreating(true)}>
          <Plus size={16} /> Nuevo
        </Button>
        {data.habits.length > 0 && (
          <Button variant="ghost" className="h-11 flex-1 text-[14px]" onClick={onManage}>
            Ver historial
          </Button>
        )}
      </div>
      <HabitSheet open={creating || !!editing} habit={editing} onClose={() => {
        setCreating(false)
        setEditing(null)
      }} />
    </div>
  )
}

function HabitRow({ habit, done, streak, onToggle, onEdit }: { habit: Habit; done: boolean; streak: number; onToggle: () => void; onEdit: () => void }) {
  return (
    <li className="flex animate-fade-up items-center gap-3 rounded-2xl px-2 py-1.5 transition-colors hover:bg-cream">
      <CheckCircle done={done} onClick={onToggle} label={`${done ? 'Desmarcar' : 'Completar'} hábito: ${habit.name}`} />
      <button onClick={onToggle} className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left" tabIndex={-1}>
        <span className="text-lg leading-none">{habit.emoji}</span>
        <span className={`truncate text-[15px] transition-colors ${done ? 'text-muted line-through decoration-mint/70' : 'text-ink'}`}>{habit.name}</span>
      </button>
      {streak > 1 && <span className="shrink-0 text-[12px] font-bold text-orange-400">🔥 {streak}</span>}
      <button onClick={onEdit} aria-label={`Editar o eliminar ${habit.name}`} className="shrink-0 rounded-full p-1.5 text-muted/70 transition hover:bg-lilac/60 hover:text-ink">
        <MoreHorizontal size={18} />
      </button>
    </li>
  )
}
