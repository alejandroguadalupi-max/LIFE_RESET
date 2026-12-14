import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronRight, Flag, Heart, PenLine, Send, Trash2 } from 'lucide-react'
import { Button, inputCls, Label, Modal, useConfirm, useToast } from '../../components/ui'
import { buildFeed, hookOf, storyOfTheDay, type FeedCard, type Story, type Truth } from '../../lib/stories'
import {
  deleteMyStory,
  errorText,
  fetchCommunityStories,
  likeStory,
  myStoryMarks,
  postStory,
  reportStory,
  shareText,
  type CommunityStory,
} from '../../lib/social'
import { useApp } from '../../state/AppContext'
import { useCloud } from '../../state/CloudContext'
import { useProfile } from '../league/useProfile'

/**
 * Dopamina buena: un feed vertical como el de las redes, pero de historias reales.
 * Cada historia empieza con un gancho sin decir quién es; tocas para descubrirlo y seguir.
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

type Card = FeedCard | { kind: 'community'; story: CommunityStory }
type Section = 'para-ti' | 'comunidad'

export function DopamineView({ onAuth }: { onAuth: () => void }) {
  const { today } = useApp()
  const cloud = useCloud()
  const [section, setSection] = useState<Section>('para-ti')
  const [count, setCount] = useState(PAGE)
  const [height, setHeight] = useState<number>()
  const [active, setActive] = useState(0)
  const [community, setCommunity] = useState<CommunityStory[]>([])
  const [marks, setMarks] = useState<{ mine: string[]; liked: string[] }>({ mine: [], liked: [] })
  const [writing, setWriting] = useState(false)
  const feed = useRef<HTMLDivElement>(null)

  const load = useCallback(() => {
    fetchCommunityStories()
      .then(setCommunity)
      .catch(() => setCommunity([]))
    if (cloud.user) myStoryMarks().then(setMarks).catch(() => {})
  }, [cloud.user])
  useEffect(load, [load])

  // Para ti: historias reales + «para y piensa» + una de la comunidad cada 4.
  const cards: Card[] =
    section === 'comunidad' ? community.map((s) => ({ kind: 'community' as const, story: s })) : mix(buildFeed(today, count), community)

  // El feed ocupa justo el hueco entre la cabecera y la barra de abajo.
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

  // En el ordenador: flechas arriba/abajo para cambiar de historia.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = feed.current
      if (!el || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || document.querySelector('[role=dialog]')) return
      e.preventDefault()
      el.scrollBy({ top: (e.key === 'ArrowDown' ? 1 : -1) * el.clientHeight, behavior: 'smooth' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const changeSection = (s: Section) => {
    setSection(s)
    setActive(0)
    feed.current?.scrollTo({ top: 0 })
  }

  const write = () => (cloud.user ? setWriting(true) : onAuth())

  return (
    <div className="mx-auto max-w-[460px]">
      <div className="mb-3 flex items-center gap-2">
        <div className="flex flex-1 rounded-2xl bg-lilac/50 p-1" role="tablist">
          {(
            [
              ['para-ti', 'Para ti'],
              ['comunidad', 'Comunidad'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              role="tab"
              aria-selected={section === id}
              onClick={() => changeSection(id)}
              className={`flex-1 rounded-xl py-2 text-[14px] font-semibold transition ${section === id ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
            >
              {label}
            </button>
          ))}
        </div>
        <button onClick={write} className="flex h-[42px] shrink-0 items-center gap-1.5 rounded-2xl bg-ink px-3.5 text-[13px] font-bold text-cream transition active:scale-95">
          <PenLine size={15} /> Cuenta la tuya
        </button>
      </div>

      <div
        ref={feed}
        onScroll={(e) => {
          const el = e.currentTarget
          const i = Math.round(el.scrollTop / el.clientHeight)
          if (i !== active) setActive(i)
          if (section === 'para-ti' && i >= count - 4) setCount((c) => c + PAGE)
        }}
        className="snap-y snap-mandatory overflow-y-auto overscroll-contain rounded-[32px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ height }}
        aria-label="Historias. Toca para avanzar, desliza para ver la siguiente."
      >
        {section === 'comunidad' && cards.length === 0 && <EmptyCommunity onWrite={write} />}
        {cards.map((c, i) => (
          <div key={`${section}-${i}`} className="h-full snap-start snap-always pb-3">
            {c.kind === 'story' && <StorySlide story={c.story} n={i} first={i === 0 && section === 'para-ti'} active={i === active} />}
            {c.kind === 'truth' && <TruthSlide truth={c.truth} />}
            {c.kind === 'community' && (
              <CommunitySlide
                story={c.story}
                n={i}
                active={i === active}
                mine={marks.mine.includes(c.story.id)}
                liked={marks.liked.includes(c.story.id)}
                onNeedAuth={onAuth}
                onChanged={load}
              />
            )}
          </div>
        ))}
      </div>
      <WriteStorySheet
        open={writing}
        onClose={() => setWriting(false)}
        onPosted={() => {
          setWriting(false)
          load()
          changeSection('comunidad')
        }}
      />
    </div>
  )
}

function mix(feed: FeedCard[], community: CommunityStory[]): Card[] {
  if (!community.length) return feed
  const out: Card[] = []
  let c = 0
  feed.forEach((card, i) => {
    out.push(card)
    if (i % 4 === 3) out.push({ kind: 'community', story: community[c++ % community.length] })
  })
  return out
}

/* ---------- Tarjeta por pasos: se avanza tocando (como las historias de Instagram) ---------- */

function Beats({ beats, gradient, active, rail, label }: { beats: ReactNode[]; gradient: string; active: boolean; rail?: ReactNode; label: string }) {
  const [i, setI] = useState(0)
  const last = beats.length - 1

  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[role=dialog]')) return
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        setI((x) => Math.min(last, x + 1))
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setI((x) => Math.max(0, x - 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active, last])

  return (
    <article
      aria-label={label}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        if (e.clientX - r.left < r.width * 0.3) setI((x) => Math.max(0, x - 1))
        else setI((x) => Math.min(last, x + 1))
      }}
      className={`relative flex h-full cursor-pointer select-none flex-col overflow-hidden rounded-[32px] bg-gradient-to-br p-6 pt-5 text-white shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)] ${gradient}`}
    >
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
      <div className="relative flex gap-1" aria-hidden>
        {beats.map((_, k) => (
          <span key={k} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
            <span className={`block h-full rounded-full bg-white transition-all duration-300 ${k <= i ? 'w-full' : 'w-0'}`} />
          </span>
        ))}
      </div>
      <div
        key={i}
        className="relative flex min-h-0 flex-1 animate-fade-up flex-col justify-center overflow-y-auto py-4 pr-12 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {beats[i]}
      </div>
      {rail && (
        <div className="absolute bottom-6 right-4 flex flex-col items-center gap-4" onClick={(e) => e.stopPropagation()}>
          {rail}
        </div>
      )}
      <p className="relative text-[11px] font-semibold text-white/60">{i < last ? 'Toca para seguir' : 'Desliza hacia arriba para la siguiente'}</p>
    </article>
  )
}

function RailButton({ icon, label, onClick, active }: { icon: ReactNode; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button onClick={onClick} aria-label={label} className={`grid h-11 w-11 place-items-center rounded-full backdrop-blur transition active:scale-90 ${active ? 'bg-white text-rose-500' : 'bg-white/15 text-white'}`}>
      {icon}
    </button>
  )
}

/* ---------- Historias reales ---------- */

function StorySlide({ story, n, first, active }: { story: Story; n: number; first: boolean; active: boolean }) {
  const toast = useToast()
  const hook = hookOf(story)
  const beats: ReactNode[] = [
    <div key="hook">
      {first && <p className="mb-4 text-[13px] font-semibold text-white/70">La historia de hoy</p>}
      <p className="text-[29px] font-extrabold leading-[1.12] tracking-tight">{hook}</p>
      <p className="mt-6 text-[17px] font-bold text-white/85">¿Sabes quién es?</p>
      <p className="mt-1 flex items-center gap-1 text-[13px] text-white/60">
        Piénsalo y toca para descubrirlo <ChevronRight size={14} />
      </p>
    </div>,
    <div key="who">
      <p className="text-[72px] leading-none">{story.emoji}</p>
      <p className="mt-5 text-[34px] font-extrabold leading-[1.05] tracking-tight">{story.name}</p>
      <p className="mt-1 text-[15px] font-semibold text-white/75">{story.role}</p>
      <p className="mt-5 text-[19px] font-bold leading-snug text-white/90">{story.title}</p>
    </div>,
    ...story.story.map((p) => (
      <p key={p.slice(0, 20)} className="text-[20px] font-medium leading-[1.5] text-white/95">
        {p}
      </p>
    )),
    <div key="lesson">
      <p className="text-[30px] font-extrabold leading-[1.15] tracking-tight">{story.lesson}</p>
      <p className="mt-6 text-[12px] leading-snug text-white/55">Fuente: {story.source}</p>
    </div>,
  ]
  const share = async () => {
    const r = await shareText(`${hook}\n\n¿Sabes quién es? Descúbrelo en LIFE RESET:\n${window.location.origin}${window.location.pathname}#dopamina`)
    if (r === 'copied') toast({ emoji: '📋', message: 'Copiado. Pégalo donde quieras.' })
  }
  return (
    <Beats
      beats={beats}
      gradient={GRADIENTS[n % GRADIENTS.length]}
      active={active}
      label={`Historia: ${hook}`}
      rail={<RailButton icon={<Send size={19} />} label="Compartir" onClick={share} />}
    />
  )
}

function TruthSlide({ truth }: { truth: Truth }) {
  return (
    <article className="relative flex h-full flex-col justify-center overflow-hidden rounded-[32px] bg-gradient-to-br from-lavender via-accent-deep to-[#1e1b4b] p-7 text-white shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]">
      <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <p className="relative text-[56px] leading-none">{truth.emoji}</p>
      <h2 className="relative mt-4 text-[32px] font-extrabold leading-[1.05] tracking-tight">{truth.title}</h2>
      <p className="relative mt-4 text-[18px] leading-relaxed text-white/90">{truth.text}</p>
      <p className="relative mt-6 text-[11px] text-white/60">{truth.source}</p>
    </article>
  )
}

/* ---------- Historias de la comunidad ---------- */

/** Parte un texto largo en trozos que quepan en pantalla. */
export function chunks(text: string): string[] {
  const out: string[] = []
  for (const para of text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)) {
    if (para.length <= 280) {
      out.push(para)
      continue
    }
    let cur = ''
    for (const s of para.match(/[^.!?…]+[.!?…]*\s*/g) ?? [para]) {
      if (cur && (cur + s).length > 240) {
        out.push(cur.trim())
        cur = ''
      }
      cur += s
    }
    if (cur.trim()) out.push(cur.trim())
  }
  return out
}

function CommunitySlide({
  story,
  n,
  active,
  mine,
  liked,
  onNeedAuth,
  onChanged,
}: {
  story: CommunityStory
  n: number
  active: boolean
  mine: boolean
  liked: boolean
  onNeedAuth: () => void
  onChanged: () => void
}) {
  const cloud = useCloud()
  const toast = useToast()
  const confirm = useConfirm()
  const [like, setLike] = useState({ on: liked, n: story.likes })
  useEffect(() => setLike({ on: liked, n: story.likes }), [liked, story.likes])

  const toggleLike = async () => {
    if (!cloud.user) return onNeedAuth()
    const prev = like
    const on = !like.on
    setLike({ on, n: like.n + (on ? 1 : -1) })
    try {
      setLike({ on, n: await likeStory(story.id, on) })
    } catch (e) {
      setLike(prev)
      toast({ emoji: '⚠️', message: errorText(e) })
    }
  }

  const report = async () => {
    if (!cloud.user) return onNeedAuth()
    const ok = await confirm({
      title: '¿Denunciar esta historia?',
      message: 'Si es ofensiva, falsa o no tiene nada que ver, la revisaremos. Con varias denuncias se oculta sola.',
      confirmLabel: 'Denunciar',
      danger: true,
    })
    if (!ok) return
    try {
      await reportStory(story.id, '')
      toast({ emoji: '🚩', message: 'Gracias. La revisaremos.' })
    } catch (e) {
      toast({ emoji: '⚠️', message: errorText(e) })
    }
  }

  const remove = async () => {
    if (!(await confirm({ title: '¿Borrar tu historia?', confirmLabel: 'Borrar', danger: true }))) return
    try {
      await deleteMyStory(story.id)
      toast({ emoji: '🗑️', message: 'Historia borrada' })
      onChanged()
    } catch (e) {
      toast({ emoji: '⚠️', message: errorText(e) })
    }
  }

  const beats: ReactNode[] = [
    <div key="t">
      <p className="mb-4 text-[13px] font-semibold text-white/70">Historia de {story.author}</p>
      <p className="text-[29px] font-extrabold leading-[1.12] tracking-tight">{story.title}</p>
    </div>,
    ...chunks(story.body).map((p, k) => (
      <p key={k} className="text-[20px] font-medium leading-[1.5] text-white/95">
        {p}
      </p>
    )),
  ]
  if (story.lesson)
    beats.push(
      <div key="l">
        <p className="text-[30px] font-extrabold leading-[1.15] tracking-tight">{story.lesson}</p>
        <p className="mt-5 text-[13px] text-white/60">— {story.author}</p>
      </div>,
    )

  return (
    <Beats
      beats={beats}
      gradient={GRADIENTS[(n + 3) % GRADIENTS.length]}
      active={active}
      label={`Historia de ${story.author}: ${story.title}`}
      rail={
        <>
          <div className="flex flex-col items-center gap-1">
            <RailButton icon={<Heart size={20} fill={like.on ? 'currentColor' : 'none'} />} label={like.on ? 'Quitar me gusta' : 'Me gusta'} onClick={toggleLike} active={like.on} />
            <span className="text-[12px] font-bold tabular-nums">{like.n}</span>
          </div>
          {mine ? <RailButton icon={<Trash2 size={18} />} label="Borrar mi historia" onClick={remove} /> : <RailButton icon={<Flag size={18} />} label="Denunciar" onClick={report} />}
        </>
      }
    />
  )
}

function EmptyCommunity({ onWrite }: { onWrite: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center rounded-[32px] bg-gradient-to-br from-[#1e1b4b] via-[#3b2a8a] to-[#7c3aed] p-8 text-center text-white">
      <p className="text-[56px]">✍️</p>
      <p className="mt-4 text-[26px] font-extrabold leading-tight">Aquí van las historias de la gente que usa la app</p>
      <p className="mt-3 text-[15px] text-white/80">Algo que te costó y conseguiste. Un cambio de vida. Lo que sea que pueda ayudar a otra persona.</p>
      <button onClick={onWrite} className="mt-6 rounded-2xl bg-white px-6 py-3 text-[15px] font-bold text-[#3b2a8a]">
        Escribir la primera
      </button>
    </div>
  )
}

function WriteStorySheet({ open, onClose, onPosted }: { open: boolean; onClose: () => void; onPosted: () => void }) {
  const toast = useToast()
  const profile = useProfile(open)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [lesson, setLesson] = useState('')
  const [anon, setAnon] = useState(false)
  const [nick, setNick] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const needsNick = !anon && profile.loaded && !profile.nickname
  const valid = title.trim().length >= 5 && body.trim().length >= 80 && (!needsNick || nick.trim().length >= 2)

  const submit = async () => {
    if (!valid || busy) return
    setBusy(true)
    setError('')
    try {
      if (needsNick) await profile.save(nick)
      await postStory(title, body, lesson, anon)
      toast({ emoji: '🙌', message: 'Publicada. Gracias por compartirla.' })
      setTitle('')
      setBody('')
      setLesson('')
      onPosted()
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Cuenta tu historia" wide>
      <p className="-mt-2 mb-4 text-[13px] leading-relaxed text-muted">Algo que te costó y conseguiste, o un cambio que hiciste en tu vida. La podrá leer toda la gente que usa la app.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        className="space-y-4"
      >
        <div>
          <Label>Título</Label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={90} placeholder="Ej.: Dejé de fumar después de 10 años" className={inputCls} />
        </div>
        <div>
          <Label>Tu historia</Label>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={1500} rows={7} placeholder="Cómo estabas, qué hiciste y qué cambió." className={`${inputCls} resize-none`} />
          <p className={`mt-1 text-right text-[11px] tabular-nums ${body.trim().length < 80 ? 'text-muted' : 'text-mint-dark'}`}>
            {body.trim().length < 80 ? `Faltan ${80 - body.trim().length} caracteres` : `${body.length} / 1500`}
          </p>
        </div>
        <div>
          <Label>Lo que aprendiste (opcional)</Label>
          <input value={lesson} onChange={(e) => setLesson(e.target.value)} maxLength={140} placeholder="Una frase para quien la lea" className={inputCls} />
        </div>
        {needsNick && (
          <div>
            <Label>Tu nombre en la app</Label>
            <input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} placeholder="Cómo quieres que te vean" className={inputCls} />
          </div>
        )}
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl bg-cream px-4 py-3">
          <span className="text-[14px] font-semibold text-ink">Publicar como anónimo</span>
          <input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} className="h-5 w-5 accent-[var(--color-lavender)]" />
        </label>
        {error && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-[13px] font-semibold text-rose-600">{error}</p>}
        <Button type="submit" className="w-full" disabled={!valid || busy}>
          {busy ? 'Publicando…' : 'Publicar'}
        </Button>
      </form>
    </Modal>
  )
}

/** La historia de hoy en la pantalla Hoy: solo el gancho, para que entre la curiosidad. */
export function StoryTeaser({ onOpen }: { onOpen: () => void }) {
  const { today } = useApp()
  const story = storyOfTheDay(today)
  return (
    <button
      onClick={onOpen}
      className="group block w-full animate-fade-up rounded-[24px] bg-gradient-to-br from-[#1e1b4b] via-[#3b2a8a] to-[#7c3aed] p-5 text-left text-white shadow-[0_16px_40px_-20px_rgba(59,42,138,0.8)] transition active:scale-[0.99]"
    >
      <p className="text-[12px] font-semibold text-white/70">La historia de hoy</p>
      <p className="mt-1.5 text-[18px] font-extrabold leading-snug">{hookOf(story)}</p>
      <p className="mt-3 flex items-center gap-1 text-[13px] font-bold text-white/85">
        ¿Sabes quién es? <ChevronRight size={15} className="transition group-hover:translate-x-0.5" />
      </p>
    </button>
  )
}
