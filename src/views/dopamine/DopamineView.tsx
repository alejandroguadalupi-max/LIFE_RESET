import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { BookOpen, Check, ChevronRight, Flame, Minus, Plus, ShieldCheck, Smartphone, X, Zap } from 'lucide-react'
import { Card, PageTitle } from '../../components/Card'
import { useCelebrate } from '../../components/Confetti'
import { Button, Modal, useToast } from '../../components/ui'
import { addDays, dow, formatShort, WEEKDAY_LETTERS } from '../../lib/date'
import { STORIES, storyById, storyOfTheDay, type Story } from '../../lib/stories'
import type { DateKey } from '../../lib/types'
import { useApp } from '../../state/AppContext'

/**
 * Dopamina buena: una historia real de superación cada día, un botón para vencer
 * las ganas de hacer scroll y un registro sencillo del tiempo en redes sociales.
 */
export function DopamineView() {
  return (
    <>
      <PageTitle title="Dopamina" subtitle="Menos scroll, más vida. Tu dosis diaria de la buena." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <StoryCard />
          <UrgeCard />
        </div>
        <div className="space-y-4">
          <SocialCard />
          <StoryArchive />
        </div>
      </div>
    </>
  )
}

/* ---------- Historia del día ---------- */

function StoryCard() {
  const { data, today } = useApp()
  const story = storyOfTheDay(today)
  const [open, setOpen] = useState(false)
  const read = data.stories[today] === story.id
  return (
    <>
      <section className="relative animate-fade-up overflow-hidden rounded-[28px] bg-gradient-to-br from-lavender via-lavender to-accent-deep p-6 text-white shadow-[0_20px_50px_-20px_var(--color-lavender)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/15" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-white/10" />
        <p className="relative text-[11px] font-bold tracking-[0.18em] opacity-90">HISTORIA REAL DE HOY</p>
        <div className="relative mt-3 flex items-start gap-3">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/20 text-[30px] backdrop-blur-sm">{story.emoji}</span>
          <div className="min-w-0">
            <h2 className="text-[22px] font-extrabold leading-tight tracking-tight">{story.title}</h2>
            <p className="mt-1 text-[13px] font-semibold opacity-90">
              {story.name} · {story.role}
            </p>
          </div>
        </div>
        <p className="relative mt-4 line-clamp-3 text-[14px] leading-relaxed opacity-95">{story.story[0]}</p>
        <button
          onClick={() => setOpen(true)}
          className="relative mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[15px] font-bold text-accent-deep shadow-lg transition active:scale-[0.98]"
        >
          {read ? <Check size={18} /> : <BookOpen size={18} />}
          {read ? 'Leída · volver a leer' : 'Leer la historia · 1 min'}
        </button>
      </section>
      <StoryReader story={story} open={open} onClose={() => setOpen(false)} canAccept={!data.stories[today]} />
    </>
  )
}

export function StoryReader({ story, open, onClose, canAccept }: { story: Story; open: boolean; onClose: () => void; canAccept?: boolean }) {
  const { actions } = useApp()
  const toast = useToast()
  const accept = () => {
    actions.readStory(story.id)
    toast({ emoji: '🔥', message: 'Reto aceptado. Hoy eliges tú, no el algoritmo.' })
    onClose()
  }
  return (
    <Modal open={open} onClose={onClose}>
      <div className="-mt-2">
        <div className="flex items-center gap-3">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-lilac text-[30px]">{story.emoji}</span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-[0.16em] text-lavender">HISTORIA REAL</p>
            <h2 className="text-[20px] font-extrabold leading-tight tracking-tight text-ink">{story.title}</h2>
            <p className="text-[13px] font-semibold text-muted">
              {story.name} · {story.role}
            </p>
          </div>
        </div>
        <div className="mt-5 space-y-3 text-[15px] leading-relaxed text-ink">
          {story.story.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
        <div className="mt-5 rounded-2xl border-l-4 border-lavender bg-lilac/50 px-4 py-3">
          <p className="text-[11px] font-bold tracking-[0.14em] text-lavender-dark">LA LECCIÓN</p>
          <p className="mt-1 text-[15px] font-semibold text-ink">{story.lesson}</p>
        </div>
        <div className="mt-3 rounded-2xl bg-mint-soft px-4 py-3">
          <p className="text-[11px] font-bold tracking-[0.14em] text-mint-dark">TU RETO DE HOY</p>
          <p className="mt-1 text-[15px] font-semibold text-ink">{story.challenge}</p>
        </div>
        <p className="mt-3 text-[11px] text-muted">Fuente: {story.source}</p>
        {canAccept ? (
          <Button className="mt-5 w-full" onClick={accept}>
            <Flame size={17} /> Acepto el reto
          </Button>
        ) : (
          <Button variant="ghost" className="mt-5 w-full" onClick={onClose}>
            Cerrar
          </Button>
        )}
      </div>
    </Modal>
  )
}

/** Avance de la historia del día para la pantalla Hoy. */
export function StoryTeaser({ onOpen }: { onOpen: () => void }) {
  const { data, today } = useApp()
  const story = storyOfTheDay(today)
  const read = !!data.stories[today]
  return (
    <button
      onClick={onOpen}
      className="group flex w-full animate-fade-up items-center gap-3.5 rounded-[24px] bg-gradient-to-r from-lavender to-accent-deep p-4 text-left text-white shadow-[0_16px_40px_-20px_var(--color-lavender)] transition active:scale-[0.99]"
    >
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/20 text-[26px]">{story.emoji}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-bold tracking-[0.16em] opacity-90">{read ? 'YA TIENES TU DOSIS DE HOY' : 'TU DOSIS DE DOPAMINA BUENA'}</span>
        <span className="mt-0.5 block truncate text-[15px] font-bold">{story.title}</span>
        <span className="block truncate text-[12px] opacity-90">{story.name}</span>
      </span>
      <ChevronRight size={20} className="shrink-0 opacity-90 transition group-hover:translate-x-0.5" />
    </button>
  )
}

/* ---------- Ganas de hacer scroll ---------- */

const URGE_SECONDS = 60
const ALTERNATIVES = [
  ['💧', 'Bebe un vaso de agua'],
  ['🫁', 'Respira hondo 5 veces'],
  ['🙆', 'Levántate y estírate'],
  ['🪟', 'Mira por la ventana un minuto'],
  ['📖', 'Lee una página de un libro'],
  ['✍️', 'Apunta lo que sientes ahora'],
  ['🚶', 'Da una vuelta corta'],
  ['📞', 'Escribe a alguien que quieres'],
]

function UrgeCard() {
  const { data, today } = useApp()
  const [active, setActive] = useState(false)
  const todayCount = data.urges[today] ?? 0
  const total = Object.values(data.urges).reduce((s, n) => s + n, 0)
  return (
    <Card eyebrow="SOS SCROLL" title="¿Ganas de abrir redes?" icon={<Zap size={19} />}>
      <p className="-mt-1 text-[13px] leading-relaxed text-muted">
        Las ganas de mirar el móvil suben y bajan como una ola. Si aguantas un minuto, casi siempre se pasan. Pulsa el botón y te acompaño.
      </p>
      <button
        onClick={() => setActive(true)}
        className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-lavender to-accent-deep text-[16px] font-extrabold text-white shadow-[0_12px_30px_-14px_var(--color-lavender)] transition active:scale-[0.98]"
      >
        <ShieldCheck size={20} /> Tengo ganas de hacer scroll
      </button>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-cream px-3 py-2.5">
          <p className="text-[11px] font-semibold text-muted">Vencidas hoy</p>
          <p className="text-[20px] font-extrabold tabular-nums text-ink">{todayCount}</p>
        </div>
        <div className="rounded-2xl bg-cream px-3 py-2.5">
          <p className="text-[11px] font-semibold text-muted">En total</p>
          <p className="text-[20px] font-extrabold tabular-nums text-ink">{total}</p>
        </div>
      </div>
      {active && <UrgeOverlay onClose={() => setActive(false)} />}
    </Card>
  )
}

function UrgeOverlay({ onClose }: { onClose: () => void }) {
  const { actions } = useApp()
  const toast = useToast()
  const celebrate = useCelebrate()
  const start = useRef(Date.now())
  const [now, setNow] = useState(Date.now())
  const elapsed = Math.min(URGE_SECONDS, (now - start.current) / 1000)
  const done = elapsed >= URGE_SECONDS
  const [first] = useState(() => Math.floor(Math.random() * ALTERNATIVES.length))
  const alt = ALTERNATIVES[(first + Math.floor(elapsed / 12)) % ALTERNATIVES.length]

  useEffect(() => {
    if (done) return
    const id = window.setInterval(() => setNow(Date.now()), 200)
    return () => window.clearInterval(id)
  }, [done])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const win = () => {
    actions.addUrge()
    celebrate()
    toast({ emoji: '💪', message: '¡Impulso vencido! Tu cerebro acaba de ganar.' })
    onClose()
  }

  const left = Math.ceil(URGE_SECONDS - elapsed)
  const R = 120
  const C = 2 * Math.PI * R
  return createPortal(
    <div className="fixed inset-0 z-[55] flex animate-fade-in flex-col items-center justify-center bg-gradient-to-b from-lilac via-cream to-lilac px-6 text-center" role="dialog" aria-label="Vencer las ganas de hacer scroll">
      <button onClick={onClose} aria-label="Salir" className="absolute right-5 top-[max(1.25rem,env(safe-area-inset-top))] rounded-full p-2 text-muted transition hover:bg-surface">
        <X size={22} />
      </button>
      <p className="text-[11px] font-bold tracking-[0.2em] text-lavender">{done ? 'LO HAS CONSEGUIDO' : 'AGUANTA UN MINUTO'}</p>
      <div className="relative mt-8 grid h-64 w-64 place-items-center">
        <svg viewBox="0 0 260 260" className="absolute inset-0 -rotate-90">
          <circle cx="130" cy="130" r={R} fill="none" stroke="var(--color-lilac)" strokeWidth="12" />
          <circle
            cx="130"
            cy="130"
            r={R}
            fill="none"
            stroke="var(--color-lavender)"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - elapsed / URGE_SECONDS)}
            style={{ transition: 'stroke-dashoffset 0.2s linear' }}
          />
        </svg>
        {done ? (
          <div>
            <p className="text-[56px] leading-none">🏆</p>
            <p className="mt-2 text-[18px] font-extrabold text-ink">Ola superada</p>
          </div>
        ) : (
          <div>
            <p className="text-[56px] font-extrabold leading-none tabular-nums text-ink">{left}</p>
            <p className="mt-1 text-[13px] font-semibold text-muted">segundos</p>
          </div>
        )}
      </div>
      {done ? (
        <>
          <p className="mt-8 max-w-xs text-[16px] font-semibold text-ink">Las ganas ya han bajado. Ahora decides tú qué hacer con tu tiempo.</p>
          <Button className="mt-6 w-full max-w-xs" onClick={win}>
            <ShieldCheck size={18} /> ¡Impulso vencido!
          </Button>
        </>
      ) : (
        <>
          <p className="mt-8 text-[13px] font-semibold text-muted">Mientras tanto:</p>
          <p key={alt[1]} className="mt-1 animate-fade-up text-[20px] font-extrabold text-ink">
            {alt[0]} {alt[1]}
          </p>
          <p className="mt-6 max-w-xs text-[13px] leading-relaxed text-muted">No luches contra las ganas: obsérvalas. Suben, llegan a un pico y bajan solas.</p>
        </>
      )}
    </div>,
    document.body,
  )
}

/* ---------- Tiempo en redes ---------- */

const QUICK = [0, 15, 30, 60, 90, 120, 180]
const GOALS = [30, 45, 60, 90, 120]

export const fmtMin = (m: number) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ''}`)

function SocialCard() {
  const { data, today, actions } = useApp()
  const yesterday = addDays(today, -1)
  // Por la mañana lo útil es apuntar el día de ayer completo (el móvil ya lo tiene cerrado).
  const [which, setWhich] = useState<'today' | 'yesterday'>(() => (data.social[yesterday] === undefined && new Date().getHours() < 13 ? 'yesterday' : 'today'))
  const [editGoal, setEditGoal] = useState(false)
  const [help, setHelp] = useState(false)
  const day = which === 'today' ? today : yesterday
  const goal = data.settings.socialGoal
  const value = data.social[day]
  const days: DateKey[] = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const max = Math.max(goal * 1.5, ...days.map((d) => data.social[d] ?? 0), 30)
  const logged = days.filter((d) => data.social[d] !== undefined)
  const under = logged.filter((d) => data.social[d]! <= goal).length
  const set = (m: number | null) => actions.setSocial(m === null ? null : Math.max(0, m), day)

  return (
    <Card eyebrow="SCREEN TIME" title="Tiempo en redes" icon={<Smartphone size={19} />}>
      <div className="mb-3 flex rounded-2xl bg-cream p-1">
        {(['yesterday', 'today'] as const).map((w) => (
          <button
            key={w}
            onClick={() => setWhich(w)}
            className={`flex-1 rounded-xl py-1.5 text-[13px] font-bold transition ${which === w ? 'bg-surface text-ink shadow-sm' : 'text-muted'}`}
          >
            {w === 'today' ? 'Hoy' : 'Ayer'}
            {data.social[w === 'today' ? today : yesterday] !== undefined && <span className="ml-1 text-mint-dark">✓</span>}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className={`text-[34px] font-extrabold leading-none tracking-tight tabular-nums ${value === undefined ? 'text-muted' : value <= goal ? 'text-mint-dark' : 'text-orange-500'}`}>
            {value === undefined ? '—' : fmtMin(value)}
          </p>
          <button onClick={() => setEditGoal((v) => !v)} className="mt-1 text-[12px] font-semibold text-lavender-dark">
            Tu límite: {fmtMin(goal)} al día · cambiar
          </button>
        </div>
        <div className="flex gap-2">
          <button className="grid h-11 w-11 place-items-center rounded-full bg-cream text-ink transition active:scale-90 disabled:opacity-30" disabled={!value} onClick={() => set((value ?? 0) - 15)} aria-label="15 minutos menos">
            <Minus size={18} />
          </button>
          <button className="grid h-11 w-11 place-items-center rounded-full bg-lilac text-lavender-dark transition active:scale-90" onClick={() => set((value ?? 0) + 15)} aria-label="15 minutos más">
            <Plus size={18} />
          </button>
        </div>
      </div>

      {editGoal && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {GOALS.map((g) => (
            <button
              key={g}
              onClick={() => {
                actions.updateSettings({ socialGoal: g })
                setEditGoal(false)
              }}
              className={`rounded-full px-3 py-1.5 text-[12px] font-bold transition ${g === goal ? 'bg-lavender text-white' : 'bg-cream text-ink'}`}
            >
              {fmtMin(g)}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {QUICK.map((m) => (
          <button key={m} onClick={() => set(m)} className={`rounded-full px-3 py-1.5 text-[12px] font-semibold transition ${value === m ? 'bg-ink text-surface' : 'bg-cream text-muted hover:text-ink'}`}>
            {m === 0 ? 'Nada' : fmtMin(m)}
          </button>
        ))}
      </div>
      <button onClick={() => setHelp(!help)} className="mt-2 text-[12px] font-semibold text-lavender-dark">
        {help ? 'Ocultar' : '¿Dónde miro mi tiempo real en el móvil?'}
      </button>
      {help && (
        <div className="mt-2 space-y-2 rounded-2xl bg-cream p-3 text-[12px] leading-relaxed text-ink/85">
          <p>
            <b>iPhone:</b> Ajustes → Tiempo de uso → Ver toda la actividad. Elige el día y mira la categoría <b>Redes sociales</b>.
          </p>
          <p>
            <b>Android:</b> Ajustes → Bienestar digital y controles parentales. Toca el gráfico y suma las apps de redes.
          </p>
          <p className="text-muted">Una web no puede leer esos datos por privacidad (ni Apple ni Google lo permiten), así que lo apuntas tú en 2 toques. Lo más fácil: cada mañana, el día de ayer.</p>
        </div>
      )}

      <div className="mt-5">
        <div className="relative flex h-28 items-end gap-2">
          <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-mint-dark/50" style={{ bottom: `${(goal / max) * 100}%` }}>
            <span className="absolute -top-4 right-0 text-[10px] font-bold text-mint-dark">límite</span>
          </div>
          {days.map((d) => {
            const v = data.social[d]
            return (
              <div key={d} className="flex h-full flex-1 flex-col justify-end">
                <div
                  className={`w-full rounded-t-lg transition-all ${v === undefined ? 'bg-cream' : v <= goal ? 'bg-mint' : 'bg-orange-300'}`}
                  style={{ height: v === undefined ? 6 : `${Math.max(4, (v / max) * 100)}%` }}
                  title={v === undefined ? 'Sin apuntar' : fmtMin(v)}
                />
              </div>
            )
          })}
        </div>
        <div className="mt-1.5 flex gap-2">
          {days.map((d) => (
            <p key={d} className={`flex-1 text-center text-[11px] font-semibold ${d === today ? 'text-lavender-dark' : 'text-muted'}`}>
              {WEEKDAY_LETTERS[dow(d)]}
            </p>
          ))}
        </div>
        <p className="mt-3 text-[13px] text-ink">
          {logged.length === 0 ? 'Apunta cada mañana el tiempo de ayer y verás tu progreso.' : `${under} de ${logged.length} días apuntados dentro de tu límite esta semana.`}
        </p>
      </div>
    </Card>
  )
}

/* ---------- Historias anteriores ---------- */

function StoryArchive() {
  const { data } = useApp()
  const [open, setOpen] = useState<Story | null>(null)
  const read = Object.entries(data.stories)
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([day, id]) => ({ day, story: storyById(id) }))
    .filter((x): x is { day: string; story: Story } => !!x.story)
  return (
    <Card eyebrow="YOUR LIBRARY" title="Historias que has leído" icon={<BookOpen size={19} />} right={<span className="text-[12px] font-bold text-muted tabular-nums">{read.length}/{STORIES.length}</span>}>
      {read.length === 0 ? (
        <p className="-mt-1 text-[13px] leading-relaxed text-muted">Cada día se desbloquea una historia real nueva. Acepta su reto y se guardará aquí para releerla cuando necesites un empujón.</p>
      ) : (
        <ul className="-mx-2">
          {read.map(({ day, story }) => (
            <li key={day}>
              <button onClick={() => setOpen(story)} className="flex w-full items-center gap-3 rounded-2xl px-2 py-2 text-left transition hover:bg-cream">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-lilac text-xl">{story.emoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold text-ink">{story.title}</span>
                  <span className="block truncate text-[12px] text-muted">
                    {story.name} · {formatShort(day)}
                  </span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-muted" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && <StoryReader story={open} open onClose={() => setOpen(null)} />}
    </Card>
  )
}
