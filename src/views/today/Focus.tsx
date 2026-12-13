import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Headphones, Pause, Play, Square, X } from 'lucide-react'
import { Card } from '../../components/Card'
import { useCelebrate } from '../../components/Confetti'
import { Ring } from '../../components/Ring'
import { Button, useToast } from '../../components/ui'
import { useApp } from '../../state/AppContext'

const OPTIONS = [15, 25, 45, 60]

function beep() {
  try {
    const ctx = new AudioContext()
    ;[0, 0.25, 0.5].forEach((t, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = [660, 880, 1046][i]
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t)
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.35)
      o.connect(g).connect(ctx.destination)
      o.start(ctx.currentTime + t)
      o.stop(ctx.currentTime + t + 0.4)
    })
  } catch {
    /* sin audio */
  }
}

export function FocusCard() {
  const { data, today, actions } = useApp()
  const [running, setRunning] = useState<number | null>(null)
  const minutesToday = data.focus[today] ?? 0
  const def = data.settings.focusMinutes

  return (
    <Card eyebrow="FOCUS MODE" title="Modo Focus" icon={<Headphones size={19} />} right={minutesToday > 0 && <span className="text-[13px] font-semibold text-lavender-dark">{minutesToday} min hoy</span>}>
      <p className="-mt-1 mb-3 text-[13px] text-muted">Una cosa. Sin distracciones. El temporizador hace el resto.</p>
      <div className="grid grid-cols-4 gap-2">
        {OPTIONS.map((m) => (
          <button
            key={m}
            onClick={() => setRunning(m)}
            className={`rounded-2xl py-3 text-center transition active:scale-95 ${m === def ? 'bg-lavender text-white shadow-[0_8px_20px_-8px_color-mix(in_oklab,var(--color-lavender)_90%,transparent)]' : 'bg-cream text-ink hover:bg-lilac/60'}`}
            aria-label={`Empezar sesión de ${m} minutos`}
          >
            <span className="block text-lg font-extrabold leading-none">{m}</span>
            <span className={`text-[11px] ${m === def ? 'text-white/80' : 'text-muted'}`}>min</span>
          </button>
        ))}
      </div>
      {running && (
        <FocusOverlay
          minutes={running}
          task={data.tasks.find((t) => !t.done && t.important)?.text ?? data.tasks.find((t) => !t.done)?.text}
          onFinish={(mins) => {
            if (mins > 0) actions.addFocus(mins)
            setRunning(null)
          }}
        />
      )}
    </Card>
  )
}

export function FocusOverlay({ minutes, task, onFinish }: { minutes: number; task?: string; onFinish: (minutes: number) => void }) {
  const toast = useToast()
  const celebrate = useCelebrate()
  const total = minutes * 60_000
  // Guardamos la hora de fin para que el tiempo sea exacto aunque el móvil bloquee la pantalla.
  const [endAt, setEndAt] = useState(() => Date.now() + total)
  const [pausedLeft, setPausedLeft] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const finished = useRef(false)

  const left = pausedLeft ?? Math.max(0, endAt - now)
  const elapsedMin = Math.floor((total - left) / 60_000)

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (left > 0 || finished.current) return
    finished.current = true
    beep()
    celebrate()
    toast({ emoji: '🎧', message: `¡Sesión de ${minutes} min completada!` })
    onFinish(minutes)
  }, [left, minutes, onFinish, celebrate, toast])

  const mm = String(Math.floor(left / 60_000)).padStart(2, '0')
  const ss = String(Math.floor((left % 60_000) / 1000)).padStart(2, '0')

  useEffect(() => {
    const prev = document.title
    document.title = `${mm}:${ss} · Focus`
    return () => {
      document.title = prev
    }
  }, [mm, ss])

  const stop = () => {
    finished.current = true
    if (elapsedMin > 0) toast({ emoji: '👏', message: `${elapsedMin} min de concentración guardados` })
    onFinish(elapsedMin)
  }

  return createPortal(
    <div className="fixed inset-0 z-[55] flex animate-fade-in flex-col items-center justify-center bg-gradient-to-b from-lilac via-cream to-lilac px-6" role="dialog" aria-label="Modo Focus">
      <button onClick={stop} aria-label="Salir del modo Focus" className="absolute right-5 top-[max(1.25rem,env(safe-area-inset-top))] rounded-full p-2 text-muted transition hover:bg-surface">
        <X size={22} />
      </button>
      <p className="text-[11px] font-bold tracking-[0.2em] text-lavender">FOCUS MODE</p>
      {task && <p className="mt-2 max-w-xs text-center text-[15px] font-semibold text-ink">{task}</p>}
      <div className="mt-8">
        <Ring value={1 - left / total} size={260} stroke={14} track="color-mix(in oklab, var(--color-lavender) 22%, transparent)">
          <div className="text-center">
            <p className="text-[64px] font-extrabold leading-none tracking-tight tabular-nums text-ink">
              {mm}:{ss}
            </p>
            <p className="mt-2 text-[13px] text-muted">{pausedLeft !== null ? 'En pausa' : 'Respira y concéntrate'}</p>
          </div>
        </Ring>
      </div>
      <div className="mt-10 flex gap-3">
        <Button variant="ghost" className="w-36 bg-surface" onClick={stop}>
          <Square size={16} fill="currentColor" /> Terminar
        </Button>
        {pausedLeft !== null ? (
          <Button
            className="w-36"
            onClick={() => {
              setEndAt(Date.now() + pausedLeft)
              setNow(Date.now())
              setPausedLeft(null)
            }}
          >
            <Play size={16} fill="currentColor" /> Seguir
          </Button>
        ) : (
          <Button className="w-36" onClick={() => setPausedLeft(left)}>
            <Pause size={16} fill="currentColor" /> Pausa
          </Button>
        )}
      </div>
    </div>,
    document.body,
  )
}
