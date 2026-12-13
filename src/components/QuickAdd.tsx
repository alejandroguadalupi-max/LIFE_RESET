import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CalendarHeart, Camera, CheckSquare, Compass, Droplet, Headphones, Leaf, PenLine, Plus, Wind } from 'lucide-react'
import { MAX_GOALS } from '../lib/logic'
import type { TabId } from './layout/tabs'
import { newBadges } from '../lib/achievements'
import { useApp } from '../state/AppContext'
import { HabitSheet } from '../views/habits/HabitSheet'
import { FocusOverlay } from '../views/today/Focus'
import { BreathOverlay, EventSheet } from '../views/today/Wellbeing'
import { useCelebrate } from './Confetti'
import { Button, inputCls, Modal, useToast } from './ui'

type Sheet = null | 'menu' | 'task' | 'goal' | 'habit' | 'event' | 'breath' | 'focus'

/** Botón flotante "+": apunta cualquier cosa en 2 toques, estés donde estés. */
export function QuickAdd({ go }: { go: (t: TabId) => void }) {
  const { data, today, actions } = useApp()
  const toast = useToast()
  const [sheet, setSheet] = useState<Sheet>(null)
  const goalsFull = data.goals.length >= MAX_GOALS
  const toDiary = () => {
    setSheet(null)
    go('diario')
  }

  const items: { key: string; icon: ReactNode; label: string; color: string; onClick: () => void; disabled?: boolean }[] = [
    { key: 'task', icon: <CheckSquare size={20} />, label: 'Tarea', color: 'bg-lilac text-lavender-dark', onClick: () => setSheet('task') },
    { key: 'diary', icon: <PenLine size={20} />, label: 'Escribir mi día', color: 'bg-rose-50 text-rose-500', onClick: toDiary },
    { key: 'photo', icon: <Camera size={20} />, label: 'Foto del día', color: 'bg-orange-50 text-orange-500', onClick: toDiary },
    { key: 'goal', icon: <Compass size={20} />, label: 'Propósito semana', color: 'bg-lilac text-lavender-dark', onClick: () => setSheet('goal'), disabled: goalsFull },
    { key: 'habit', icon: <Leaf size={20} />, label: 'Hábito', color: 'bg-mint-soft text-mint-dark', onClick: () => setSheet('habit') },
    { key: 'event', icon: <CalendarHeart size={20} />, label: 'Fecha', color: 'bg-orange-50 text-orange-500', onClick: () => setSheet('event') },
    {
      key: 'water',
      icon: <Droplet size={20} />,
      label: 'Vaso de agua',
      color: 'bg-sky-100 text-sky-500',
      onClick: () => {
        const v = (data.water[today] ?? 0) + 1
        actions.setWater(v)
        toast({ emoji: '💧', message: v >= data.settings.waterGoal ? '¡Hidratación del día completada!' : `${v}/${data.settings.waterGoal} vasos hoy` })
        setSheet(null)
      },
    },
    { key: 'focus', icon: <Headphones size={20} />, label: `Focus ${data.settings.focusMinutes} min`, color: 'bg-lilac text-lavender-dark', onClick: () => setSheet('focus') },
    { key: 'breath', icon: <Wind size={20} />, label: 'Respirar 1 min', color: 'bg-sky-100 text-sky-500', onClick: () => setSheet('breath') },
  ]

  return (
    <>
      <button
        onClick={() => setSheet('menu')}
        aria-label="Añadir rápido"
        className="fixed bottom-[calc(max(0.5rem,env(safe-area-inset-bottom))+76px)] right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-lavender to-accent-deep text-white shadow-[0_14px_30px_-10px_var(--color-lavender)] ring-4 ring-cream transition hover:scale-105 active:scale-95 md:bottom-8 md:right-8"
      >
        <Plus size={26} strokeWidth={2.6} />
      </button>

      <Modal open={sheet === 'menu'} onClose={() => setSheet(null)} title="¿Qué quieres apuntar?">
        <div className="grid grid-cols-3 gap-2.5">
          {items.map((it) => (
            <button
              key={it.key}
              disabled={it.disabled}
              onClick={it.onClick}
              className="flex flex-col items-center gap-2 rounded-2xl bg-cream px-2 py-3.5 text-[12.5px] font-semibold text-ink transition hover:bg-lilac/50 active:scale-95 disabled:opacity-40"
            >
              <span className={`grid h-11 w-11 place-items-center rounded-2xl ${it.color}`}>{it.icon}</span>
              {it.label}
            </button>
          ))}
        </div>
      </Modal>

      <TextSheet
        open={sheet === 'task'}
        title="Nueva tarea"
        placeholder="¿Qué tienes que hacer?"
        withImportant
        onClose={() => setSheet(null)}
        onSave={(text, important) => {
          actions.addTask(text, important)
          toast({ emoji: '✅', message: 'Tarea añadida a hoy' })
        }}
      />
      <TextSheet
        open={sheet === 'goal'}
        title="Propósito de la semana"
        placeholder="Esta semana quiero…"
        onClose={() => setSheet(null)}
        onSave={(text) => {
          actions.addGoal(text)
          toast({ emoji: '🎯', message: 'Propósito de la semana fijado. ¡A por ello!' })
        }}
      />
      <HabitSheet open={sheet === 'habit'} onClose={() => setSheet(null)} />
      <EventSheet state={sheet === 'event' ? { event: null } : null} onClose={() => setSheet(null)} />
      {sheet === 'focus' && (
        <FocusOverlay
          minutes={data.settings.focusMinutes}
          task={data.tasks.find((t) => !t.done && t.important)?.text ?? data.tasks.find((t) => !t.done)?.text}
          onFinish={(m) => {
            if (m > 0) actions.addFocus(m)
            setSheet(null)
          }}
        />
      )}
      {sheet === 'breath' && (
        <BreathOverlay
          minutes={1}
          onFinish={(m) => {
            if (m > 0) actions.addMindful(m)
            setSheet(null)
          }}
        />
      )}
    </>
  )
}

function TextSheet({
  open,
  title,
  placeholder,
  withImportant,
  onClose,
  onSave,
}: {
  open: boolean
  title: string
  placeholder: string
  withImportant?: boolean
  onClose: () => void
  onSave: (text: string, important: boolean) => void
}) {
  const [text, setText] = useState('')
  const [important, setImportant] = useState(false)
  useEffect(() => {
    if (open) {
      setText('')
      setImportant(false)
    }
  }, [open])
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!text.trim()) return
          onSave(text, important)
          onClose()
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={120} placeholder={placeholder} className={inputCls} autoFocus />
        {withImportant && (
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-[14px] font-medium text-ink">
            <input type="checkbox" checked={important} onChange={(e) => setImportant(e.target.checked)} className="h-4 w-4 accent-[var(--color-lavender)]" />
            ⭐ Es importante
          </label>
        )}
        <Button type="submit" className="mt-4 w-full" disabled={!text.trim()}>
          Añadir
        </Button>
      </form>
    </Modal>
  )
}

/** Celebra cada logro nuevo (una sola vez). */
export function BadgeWatcher() {
  const { data, today, actions } = useApp()
  const celebrate = useCelebrate()
  const toast = useToast()
  const first = useRef(true)

  useEffect(() => {
    if (!data.onboarded) return
    const t = window.setTimeout(() => {
      const fresh = newBadges(data, today)
      if (!fresh.length) {
        first.current = false
        return
      }
      actions.markBadges(fresh.map((b) => b.id))
      // Al abrir la app con logros antiguos sin celebrar, un solo aviso; después, uno por logro.
      if (first.current && fresh.length > 1) toast({ emoji: '🏅', message: `Has desbloqueado ${fresh.length} logros. Míralos en Tú → Logros` })
      else {
        celebrate()
        toast({ emoji: fresh[0].emoji, message: `¡Logro desbloqueado! ${fresh[0].title}` })
      }
      first.current = false
    }, 700)
    return () => window.clearTimeout(t)
  }, [data, today, actions, celebrate, toast])

  return null
}
