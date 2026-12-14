import { useCallback, useEffect, useRef, useState } from 'react'
import { refreshFriendsToday } from './friendsToday'
import { createPortal } from 'react-dom'
import { Check, Lock, Send, X } from 'lucide-react'
import { Card } from '../../components/Card'
import { Button, useConfirm, useToast } from '../../components/ui'
import { useCelebrate } from '../../components/Confetti'
import { dueHabits, isDone } from '../../lib/stats'
import {
  cleanNumber,
  errorText,
  multiplierFor,
  quizAnswer,
  quizStart,
  quizToday,
  shareText,
  squareFor,
  SocialError,
  type QuizQuestion,
  type QuizReveal,
  type QuizState,
} from '../../lib/social'
import { useApp } from '../../state/AppContext'

const SKIP_KEY = 'life-reset:game-unlocked'
const fmt = (n: number) => n.toLocaleString('es-ES')

/** Para jugar, antes hay que registrar el día: marcar hábitos (o decir que hoy no has hecho ninguno). */
function useUnlocked() {
  const { data, today } = useApp()
  const [skipped, setSkipped] = useState(() => localStorage.getItem(SKIP_KEY) === today)
  const due = dueHabits(data, today)
  const registered = due.length === 0 || due.some((h) => isDone(data, h, today)) || skipped
  const skip = () => {
    localStorage.setItem(SKIP_KEY, today)
    setSkipped(true)
  }
  return { unlocked: registered, skip }
}

export function answerText(r: { kind: 'choice' | 'number'; options: string[] | null; unit: string | null }, a: string | null) {
  if (a == null || a === '') return 'Sin responder'
  if (r.kind === 'choice') return r.options?.[Number(a)] ?? a
  const n = Number(a)
  return `${Number.isFinite(n) ? n.toLocaleString('es-ES', { maximumFractionDigits: 3 }) : a}${r.unit ? ` ${r.unit}` : ''}`
}

export function shareResult(state: QuizState, url: string) {
  const [y, m, d] = state.day.split('-')
  const squares = state.answered.map(squareFor).join('')
  const r = state.result
  return `LIFE RESET · Reto del ${Number(d)}/${Number(m)}/${y}${r && r.streak > 1 ? ` 🔥${r.streak}` : ''}\n${squares} ${fmt(r?.total ?? 0)} puntos\n¿Me ganas? ${url}`
}

/** Tarjeta del reto del día: jugar, continuar o ver tu resultado. */
export function DailyGame({ onFinished, goHabits, compact }: { onFinished?: () => void; goHabits: () => void; compact?: boolean }) {
  const toast = useToast()
  const { unlocked, skip } = useUnlocked()
  const [state, setState] = useState<QuizState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [playing, setPlaying] = useState(false)
  const [showAnswers, setShowAnswers] = useState(false)

  const load = useCallback(() => {
    quizToday()
      .then((s) => {
        setState(s)
        setError(null)
      })
      .catch((e) => setError(e instanceof SocialError && e.code === 'not_ready' ? 'not_ready' : errorText(e)))
  }, [])
  useEffect(load, [load])

  if (error === 'not_ready' || (state && state.questions === 0)) {
    return (
      <Card title="Reto del día">
        <p className="text-[14px] text-muted">El reto diario estará disponible muy pronto.</p>
      </Card>
    )
  }
  if (error) {
    return (
      <Card title="Reto del día">
        <p className="text-[14px] text-muted">{error}</p>
        <Button variant="ghost" className="mt-3 h-11 w-full" onClick={load}>
          Reintentar
        </Button>
      </Card>
    )
  }
  if (!state) {
    return (
      <Card title="Reto del día">
        <div className="h-20 animate-pulse rounded-2xl bg-cream" />
      </Card>
    )
  }

  const done = !!state.result
  const started = state.answered.length > 0 || state.pending !== null
  const url = `${window.location.origin}${window.location.pathname}`

  return (
    <>
      {done ? (
        <section className="animate-fade-up rounded-[28px] bg-gradient-to-br from-[#1e1b4b] via-[#3b2a8a] to-[#7c3aed] p-5 text-white shadow-[0_20px_50px_-24px_rgba(59,42,138,0.9)] sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[13px] font-semibold text-white/70">Reto del día · hecho</p>
              <p className="mt-1 text-[40px] font-extrabold leading-none tabular-nums">{fmt(state.result!.total)}</p>
              <p className="mt-1 text-[13px] text-white/75">
                puntos{state.result!.multiplier > 1 && ` · ×${String(state.result!.multiplier).replace('.', ',')} por racha`}
              </p>
            </div>
            <p className="text-[30px] tracking-[0.1em]">{state.answered.map(squareFor).join('')}</p>
          </div>
          <p className="mt-3 text-[13px] text-white/80">
            {state.result!.correct} de 3 · 🔥 {state.result!.streak} {state.result!.streak === 1 ? 'día' : 'días'} seguidos. Mañana, 3 preguntas nuevas.
          </p>
          <div className="mt-4 flex gap-2">
            <button
              onClick={async () => {
                const r = await shareText(shareResult(state, url))
                if (r === 'copied') toast({ emoji: '📋', message: 'Resultado copiado. Pégalo en tu grupo.' })
              }}
              className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-white text-[14px] font-bold text-[#3b2a8a]"
            >
              <Send size={16} /> Compartir
            </button>
            <button onClick={() => setShowAnswers((s) => !s)} className="h-11 flex-1 rounded-2xl bg-white/15 text-[14px] font-bold">
              {showAnswers ? 'Ocultar respuestas' : 'Ver respuestas'}
            </button>
          </div>
          {showAnswers && (
            <ol className="mt-4 space-y-2">
              {state.answered.map((r) => (
                <li key={r.q} className="rounded-2xl bg-white/10 p-3 text-[13px]">
                  <p className="font-bold">{r.question}</p>
                  <p className="mt-1 text-white/85">
                    {squareFor(r)} Respuesta: <b>{answerText(r, r.answer)}</b>
                    {!r.correct && ` · Tú: ${answerText(r, r.your_answer)}`}
                  </p>
                  <p className="mt-1 text-white/70">{r.explanation}</p>
                </li>
              ))}
            </ol>
          )}
        </section>
      ) : !unlocked && !started ? (
        <Card title="Reto del día">
          <div className="flex items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-lilac text-lavender-dark">
              <Lock size={19} />
            </span>
            <p className="text-[14px] leading-relaxed text-ink/85">Para jugar, primero marca tus hábitos de hoy. Así no se te olvida lo importante.</p>
          </div>
          <div className="mt-4 flex gap-2">
            <Button className="h-11 flex-1 text-[14px]" onClick={goHabits}>
              Marcar mis hábitos
            </Button>
            <Button variant="ghost" className="h-11 flex-1 text-[14px]" onClick={skip}>
              Hoy no he hecho ninguno
            </Button>
          </div>
        </Card>
      ) : (
        <section className="animate-fade-up rounded-[28px] bg-gradient-to-br from-[#1e1b4b] via-[#3b2a8a] to-[#7c3aed] p-5 text-white shadow-[0_20px_50px_-24px_rgba(59,42,138,0.9)] sm:p-6">
          <p className="text-[13px] font-semibold text-white/70">Reto del día</p>
          <p className="mt-1 text-[24px] font-extrabold leading-tight">{started ? `Te quedan ${3 - state.answered.length} preguntas` : '3 preguntas. 1 minuto.'}</p>
          {!compact && <p className="mt-1.5 text-[14px] text-white/80">Las mismas para todos. Acierta rápido y suma puntos para tu liga.</p>}
          <p className="mt-3 text-[13px] text-white/75">
            {state.streak_if_play > 1 ? `🔥 Si juegas hoy llevas ${state.streak_if_play} días seguidos` : '🔥 Juega cada día para multiplicar tus puntos'}
            {multiplierFor(state.streak_if_play) > 1 && ` · ×${String(multiplierFor(state.streak_if_play)).replace('.', ',')}`}
          </p>
          <button onClick={() => setPlaying(true)} className="mt-4 h-12 w-full rounded-2xl bg-white text-[16px] font-extrabold text-[#3b2a8a] transition active:scale-[0.98]">
            {started ? 'Continuar' : 'Jugar'}
          </button>
        </section>
      )}
      {playing && (
        <GameScreen
          state={state}
          onClose={() => {
            setPlaying(false)
            load()
          }}
          onFinished={(s) => {
            setState(s)
            onFinished?.()
            refreshFriendsToday()
          }}
        />
      )}
    </>
  )
}

/* ---------- La partida, a pantalla completa ---------- */

type Phase = { kind: 'loading' } | { kind: 'question'; q: QuizQuestion; endsAt: number } | { kind: 'reveal'; r: QuizReveal } | { kind: 'done' } | { kind: 'error'; msg: string }

function GameScreen({ state, onClose, onFinished }: { state: QuizState; onClose: () => void; onFinished: (s: QuizState) => void }) {
  const confirm = useConfirm()
  const celebrate = useCelebrate()
  const toast = useToast()
  const [game, setGame] = useState<QuizState>(state)
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' })
  const [now, setNow] = useState(Date.now())
  const [num, setNum] = useState('')
  const sending = useRef(false)

  const next = useCallback(async (s: QuizState) => {
    const q = s.pending ?? s.answered.length
    if (s.result || q >= Math.min(3, s.questions)) {
      setPhase({ kind: 'done' })
      return
    }
    setPhase({ kind: 'loading' })
    setNum('')
    try {
      const question = await quizStart(q)
      setPhase({ kind: 'question', q: question, endsAt: Date.now() + question.seconds_left * 1000 })
    } catch (e) {
      setPhase({ kind: 'error', msg: errorText(e) })
    }
  }, [])

  // Solo al abrir: después avanza la propia partida (si no, al terminar se saltaría la última solución).
  useEffect(() => {
    next(state)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const send = useCallback(
    async (answer: string) => {
      if (phase.kind !== 'question' || sending.current) return
      sending.current = true
      try {
        const res = await quizAnswer(phase.q.q, answer)
        const s: QuizState = { ...game, pending: null, answered: [...game.answered, res.reveal], result: res.result }
        setGame(s)
        setPhase({ kind: 'reveal', r: res.reveal })
        if (res.reveal.correct) navigator.vibrate?.(30)
        if (res.result) {
          onFinished(s)
          if (res.result.correct === 3) celebrate()
        }
      } catch (e) {
        setPhase({ kind: 'error', msg: errorText(e) })
      } finally {
        sending.current = false
      }
    },
    [phase, game, onFinished, celebrate],
  )

  // Reloj
  useEffect(() => {
    if (phase.kind !== 'question') return
    const t = window.setInterval(() => setNow(Date.now()), 100)
    return () => window.clearInterval(t)
  }, [phase])
  const left = phase.kind === 'question' ? Math.max(0, (phase.endsAt - now) / 1000) : 0
  useEffect(() => {
    if (phase.kind === 'question' && left <= 0) send('')
  }, [left, phase, send])

  // Sin scroll de fondo mientras juegas
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const close = async () => {
    if (phase.kind === 'question') {
      const ok = await confirm({ title: '¿Salir a mitad de pregunta?', message: 'El tiempo sigue corriendo. Si no vuelves a tiempo, contará como fallada.', confirmLabel: 'Salir', danger: true })
      if (!ok) return
    }
    onClose()
  }

  const qIndex = phase.kind === 'question' ? phase.q.q : phase.kind === 'reveal' ? phase.r.q : game.answered.length

  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-br from-[#14122e] via-[#2b1f6b] to-[#5b21b6] text-white" role="dialog" aria-modal="true" aria-label="Reto del día">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5" aria-label={`Pregunta ${Math.min(qIndex + 1, 3)} de 3`}>
            {[0, 1, 2].map((k) => {
              const r = game.answered[k]
              return <span key={k} className={`h-2.5 w-9 rounded-full ${r ? (r.correct ? 'bg-emerald-400' : r.points > 0 ? 'bg-amber-300' : 'bg-rose-400') : k === qIndex ? 'bg-white' : 'bg-white/25'}`} />
            })}
          </div>
          <button onClick={close} aria-label="Cerrar" className="grid h-10 w-10 place-items-center rounded-full bg-white/10">
            <X size={20} />
          </button>
        </div>

        {phase.kind === 'loading' && <div className="m-auto h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-white" />}

        {phase.kind === 'error' && (
          <div className="m-auto text-center">
            <p className="text-[17px] font-bold">{phase.msg}</p>
            <button onClick={onClose} className="mt-5 rounded-2xl bg-white px-6 py-3 font-bold text-[#3b2a8a]">
              Cerrar
            </button>
          </div>
        )}

        {phase.kind === 'question' && (
          <div key={phase.q.q} className="flex flex-1 animate-fade-up flex-col">
            <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/15">
              <div className={`h-full rounded-full transition-[width] duration-100 ${left < 5 ? 'bg-rose-400' : 'bg-white'}`} style={{ width: `${(left / phase.q.seconds) * 100}%` }} />
            </div>
            <p className="mt-2 text-right text-[13px] font-bold tabular-nums text-white/75">{Math.ceil(left)} s</p>
            <p className="mt-6 text-[26px] font-extrabold leading-[1.15] tracking-tight">{phase.q.question}</p>
            {phase.q.kind === 'choice' ? (
              <div className="mt-auto grid gap-2.5 pt-6">
                {phase.q.options!.map((o, k) => (
                  <button
                    key={k}
                    onClick={() => send(String(k))}
                    className="min-h-14 rounded-2xl bg-white/12 px-4 py-3 text-left text-[16px] font-bold ring-1 ring-white/20 transition hover:bg-white/20 active:scale-[0.98]"
                  >
                    {o}
                  </button>
                ))}
              </div>
            ) : (
              <form
                className="mt-auto pt-6"
                onSubmit={(e) => {
                  e.preventDefault()
                  const n = cleanNumber(num)
                  if (n === null) return toast({ emoji: '🔢', message: 'Escribe solo un número' })
                  send(n)
                }}
              >
                <p className="mb-2 text-[14px] text-white/75">Cuanto más te acerques, más puntos.</p>
                <div className="flex items-center gap-2 rounded-2xl bg-white px-4 text-[#1e1b4b]">
                  <input
                    autoFocus
                    inputMode="decimal"
                    value={num}
                    onChange={(e) => setNum(e.target.value)}
                    placeholder="Tu número"
                    aria-label="Tu respuesta"
                    className="h-14 min-w-0 flex-1 bg-transparent text-[22px] font-extrabold outline-none placeholder:text-[#1e1b4b]/40"
                  />
                  {phase.q.unit && <span className="shrink-0 text-[15px] font-bold text-[#1e1b4b]/60">{phase.q.unit}</span>}
                </div>
                <button type="submit" disabled={!num.trim()} className="mt-3 h-14 w-full rounded-2xl bg-emerald-400 text-[17px] font-extrabold text-[#052e16] disabled:opacity-50">
                  Responder
                </button>
              </form>
            )}
          </div>
        )}

        {phase.kind === 'reveal' && (
          <div key={`r${phase.r.q}`} className="flex flex-1 animate-fade-up flex-col">
            <div className="mt-10 text-center">
              <p className="text-[64px] leading-none">{phase.r.correct ? '🎯' : phase.r.points > 0 ? '👌' : phase.r.your_answer == null ? '⏰' : '😬'}</p>
              <p className="mt-3 text-[28px] font-extrabold">
                {phase.r.correct ? '¡Correcto!' : phase.r.points > 0 ? 'Cerca' : phase.r.your_answer == null ? 'Se acabó el tiempo' : 'No era esa'}
              </p>
              <p className="mt-1 text-[18px] font-bold text-emerald-300">+{fmt(phase.r.points)} puntos</p>
            </div>
            <div className="mt-6 rounded-3xl bg-white/10 p-5 ring-1 ring-white/15">
              <p className="text-[13px] text-white/65">{phase.r.question}</p>
              <p className="mt-2 flex items-center gap-2 text-[19px] font-extrabold">
                <Check size={20} className="shrink-0 text-emerald-300" /> {answerText(phase.r, phase.r.answer)}
              </p>
              {!phase.r.correct && phase.r.your_answer != null && <p className="mt-1 text-[14px] text-white/70">Tú dijiste: {answerText(phase.r, phase.r.your_answer)}</p>}
              <p className="mt-3 text-[15px] leading-relaxed text-white/90">{phase.r.explanation}</p>
              {phase.r.source && <p className="mt-2 text-[11px] text-white/50">Fuente: {phase.r.source}</p>}
            </div>
            <button onClick={() => next(game)} className="mt-auto h-14 w-full rounded-2xl bg-white text-[17px] font-extrabold text-[#3b2a8a]">
              {game.result ? 'Ver resultado' : 'Siguiente pregunta'}
            </button>
          </div>
        )}

        {phase.kind === 'done' && game.result && (
          <div className="flex flex-1 animate-fade-up flex-col text-center">
            <p className="mt-12 text-[15px] font-semibold text-white/70">Resultado de hoy</p>
            <p className="mt-2 text-[64px] font-extrabold leading-none tabular-nums">{fmt(game.result.total)}</p>
            <p className="mt-2 text-[15px] text-white/80">
              {fmt(game.result.base)} puntos{game.result.multiplier > 1 && ` × ${String(game.result.multiplier).replace('.', ',')} por tu racha`}
            </p>
            <p className="mt-6 text-[44px] tracking-[0.15em]">{game.answered.map(squareFor).join('')}</p>
            <p className="mt-4 text-[15px] text-white/85">
              🔥 {game.result.streak} {game.result.streak === 1 ? 'día' : 'días'} seguidos jugando
            </p>
            <div className="mt-auto space-y-2.5">
              <button
                onClick={async () => {
                  const r = await shareText(shareResult(game, `${window.location.origin}${window.location.pathname}`))
                  if (r === 'copied') toast({ emoji: '📋', message: 'Resultado copiado. Pégalo en tu grupo.' })
                }}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[17px] font-extrabold text-[#3b2a8a]"
              >
                <Send size={18} /> Compartir resultado
              </button>
              <button onClick={onClose} className="h-12 w-full rounded-2xl bg-white/10 text-[15px] font-bold">
                Ver la clasificación
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
