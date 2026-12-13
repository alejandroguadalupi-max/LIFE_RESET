import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { buildFeed, storyOfTheDay, type Story, type Truth } from '../../lib/stories'
import { useApp } from '../../state/AppContext'

/**
 * Dopamina buena: un feed vertical, como el de las redes, pero de historias reales
 * de gente que no se rindió y de verdades que te recuerdan que tu tiempo vale oro.
 */
const GRADIENTS = [
  'from-[#1e1b4b] via-[#3b2a8a] to-[#7c3aed]',
  'from-[#0b1324] via-[#0f3a4a] to-[#0e7490]',
  'from-[#2a0a3d] via-[#6b1550] to-[#db2777]',
  'from-[#04170d] via-[#0d3d22] to-[#15803d]',
  'from-[#2a0e05] via-[#6b2a0c] to-[#ea580c]',
  'from-[#0b1736] via-[#16337a] to-[#2563eb]',
  'from-[#111114] via-[#27272a] to-[#52525b]',
  'from-[#33053a] via-[#6b1373] to-[#a21caf]',
]
const PAGE = 12

export function DopamineView() {
  const { today } = useApp()
  const [count, setCount] = useState(PAGE)
  const [height, setHeight] = useState<number>()
  const feed = useRef<HTMLDivElement>(null)
  const cards = buildFeed(today, count)

  // El feed ocupa justo el hueco entre la barra de arriba y la de abajo.
  useEffect(() => {
    const fit = () => {
      const el = feed.current
      if (!el) return
      const bottomBar = window.matchMedia('(min-width: 768px)').matches ? 24 : 92
      setHeight(Math.max(420, window.innerHeight - el.getBoundingClientRect().top - window.scrollY - bottomBar))
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  // En el ordenador: flechas arriba/abajo para pasar de historia.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = feed.current
      if (!el || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return
      e.preventDefault()
      el.scrollBy({ top: (e.key === 'ArrowDown' ? 1 : -1) * el.clientHeight, behavior: 'smooth' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="mx-auto max-w-[460px]">
      <div
        ref={feed}
        onScroll={(e) => {
          const el = e.currentTarget
          if (el.scrollTop / el.clientHeight >= count - 4) setCount((c) => c + PAGE)
        }}
        className="snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-[32px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ height }}
        aria-label="Historias que te motivan. Desliza para ver la siguiente."
      >
        {cards.map((c, i) => (
          <div key={i} className="h-full snap-start snap-always pb-3">
            {c.kind === 'story' ? <StorySlide story={c.story} n={i} first={i === 0} /> : <TruthSlide truth={c.truth} />}
          </div>
        ))}
      </div>
    </div>
  )
}

function StorySlide({ story, n, first }: { story: Story; n: number; first: boolean }) {
  return (
    <article className={`relative flex h-full flex-col overflow-hidden rounded-[32px] bg-gradient-to-br p-6 text-white shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)] ${GRADIENTS[n % GRADIENTS.length]}`}>
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
      <div className="relative flex items-center justify-between">
        <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-[0.16em] backdrop-blur">{first ? 'HISTORIA REAL DE HOY' : 'HISTORIA REAL'}</span>
        <span className="text-[34px] leading-none">{story.emoji}</span>
      </div>

      <div className="relative mt-5 min-h-0 flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <h2 className="text-[28px] font-extrabold leading-[1.08] tracking-tight">{story.title}</h2>
        <p className="mt-2 text-[13px] font-semibold text-white/75">
          {story.name} · {story.role}
        </p>
        <div className="mt-4 space-y-2.5 text-[15px] leading-relaxed text-white/90">
          {story.story.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}
        </div>
      </div>

      <div className="relative mt-4 rounded-2xl bg-white/15 px-4 py-3 ring-1 ring-white/20 backdrop-blur">
        <p className="text-[17px] font-extrabold leading-snug">{story.lesson}</p>
      </div>
      <div className="relative mt-3 flex items-end justify-between gap-3">
        <p className="text-[10.5px] leading-snug text-white/55">Fuente: {story.source}</p>
        {first && (
          <span className="flex shrink-0 animate-bounce items-center gap-1 text-[12px] font-bold text-white/85">
            Desliza <ChevronDown size={15} />
          </span>
        )}
      </div>
    </article>
  )
}

function TruthSlide({ truth }: { truth: Truth }) {
  return (
    <article className="relative flex h-full flex-col justify-center overflow-hidden rounded-[32px] bg-gradient-to-br from-lavender via-accent-deep to-[#1e1b4b] p-7 text-white shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]">
      <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <span className="relative w-fit rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold tracking-[0.16em]">PARA Y PIENSA</span>
      <p className="relative mt-6 text-[56px] leading-none">{truth.emoji}</p>
      <h2 className="relative mt-4 text-[32px] font-extrabold leading-[1.05] tracking-tight">{truth.title}</h2>
      <p className="relative mt-4 text-[17px] leading-relaxed text-white/90">{truth.text}</p>
      <p className="relative mt-6 text-[11px] text-white/60">{truth.source}</p>
    </article>
  )
}

/** Avance de la historia del día para la pantalla Hoy. */
export function StoryTeaser({ onOpen }: { onOpen: () => void }) {
  const { today } = useApp()
  const story = storyOfTheDay(today)
  return (
    <button
      onClick={onOpen}
      className="group flex w-full animate-fade-up items-center gap-3.5 rounded-[24px] bg-gradient-to-r from-lavender to-accent-deep p-4 text-left text-white shadow-[0_16px_40px_-20px_var(--color-lavender)] transition active:scale-[0.99]"
    >
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/20 text-[26px]">{story.emoji}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-bold tracking-[0.16em] opacity-90">TU DOSIS DE MOTIVACIÓN</span>
        <span className="mt-0.5 block truncate text-[15px] font-bold">{story.title}</span>
        <span className="block truncate text-[12px] opacity-90">{story.name}</span>
      </span>
      <ChevronRight size={20} className="shrink-0 opacity-90 transition group-hover:translate-x-0.5" />
    </button>
  )
}
