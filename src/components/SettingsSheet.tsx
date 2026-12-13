import { useEffect, useState } from 'react'
import { Monitor, Moon, RotateCcw, Sun } from 'lucide-react'
import type { Accent, Theme } from '../lib/types'
import { useApp } from '../state/AppContext'
import { useCloud } from '../state/CloudContext'
import { AccountSection } from './AccountSection'
import type { AuthMode } from './AuthSheet'
import { Logo } from './Logo'
import { inputCls, Label, Modal, Segmented, useConfirm } from './ui'

const ACCENT_SWATCH: { id: Accent; label: string; color: string }[] = [
  { id: 'lavanda', label: 'Lavanda', color: '#a78bfa' },
  { id: 'oceano', label: 'Océano', color: '#60a5fa' },
  { id: 'rosa', label: 'Rosa', color: '#f472b6' },
  { id: 'esmeralda', label: 'Esmeralda', color: '#34d399' },
  { id: 'ambar', label: 'Ámbar', color: '#f59e0b' },
  { id: 'grafito', label: 'Grafito', color: '#71717a' },
]

export function SettingsSheet({ open, onClose, onAuth }: { open: boolean; onClose: () => void; onAuth: (m: AuthMode) => void }) {
  const { data, actions } = useApp()
  const cloud = useCloud()
  const signedIn = !!cloud.user
  const confirm = useConfirm()
  const s = data.settings
  const [name, setName] = useState(s.userName)

  useEffect(() => {
    if (!open) return
    setName(s.userName)
  }, [open, s.userName])

  const reset = async () => {
    const ok = await confirm({
      title: '¿Restablecer todos los datos?',
      message: signedIn
        ? 'Se borrarán hábitos, tareas, metas, diario, fotos, dinero e historial, aquí y en tu cuenta. No se puede deshacer.'
        : 'Se borrarán hábitos, tareas, metas, diario, fotos, dinero e historial de este dispositivo. No se puede deshacer.',
      confirmLabel: 'Borrar todo',
      danger: true,
    })
    if (ok) {
      actions.resetAll()
      onClose()
    }
  }

  const rowCls = 'flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-[14px] font-semibold text-ink transition hover:bg-cream'

  return (
    <Modal open={open} onClose={onClose} title="Ajustes">
      <AccountSection
        onAuth={(m) => {
          onClose()
          onAuth(m)
        }}
        onDone={onClose}
      />

      <Label>Apariencia</Label>
      <Segmented<Theme>
        value={s.theme}
        onChange={(theme) => actions.updateSettings({ theme })}
        options={[
          { value: 'system', label: <><Monitor size={15} /> Auto</> },
          { value: 'light', label: <><Sun size={15} /> Claro</> },
          { value: 'dark', label: <><Moon size={15} /> Oscuro</> },
        ]}
      />
      <div className="mt-3 flex justify-between gap-1.5">
        {ACCENT_SWATCH.map((a) => (
          <button
            key={a.id}
            onClick={() => actions.updateSettings({ accent: a.id })}
            title={a.label}
            aria-pressed={s.accent === a.id}
            className={`flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-[10.5px] font-semibold transition ${s.accent === a.id ? 'bg-lilac text-ink' : 'text-muted hover:bg-cream'}`}
          >
            <span className={`h-7 w-7 rounded-full ring-offset-2 ring-offset-surface transition ${s.accent === a.id ? 'ring-2 ring-[var(--color-ink)]' : ''}`} style={{ background: a.color }} />
            {a.label}
          </button>
        ))}
      </div>


      <div className="mt-5">
      <Label>Tu nombre</Label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={() => actions.updateSettings({ userName: name })}
        maxLength={30}
        placeholder="Para saludarte (opcional)"
        className={inputCls}
      />
      </div>

      <button className={`${rowCls} mt-5 text-rose-500 hover:bg-rose-50`} onClick={reset}>
        <RotateCcw size={18} /> Restablecer todos los datos
      </button>

      <div className="mt-5 rounded-2xl bg-lilac/50 p-4 text-[12px] leading-relaxed text-ink/80">
        <b className="text-ink">📲 Tenla siempre a mano:</b> en iPhone, toca Compartir → “Añadir a pantalla de inicio”. En Android, menú ⋮ → “Añadir a pantalla de inicio”.
      </div>

      <div className="mt-6 flex flex-col items-center gap-2">
        <Logo height={34} />
        <p className="text-[12px] font-semibold text-muted">Your life, one reset at a time.</p>
      </div>
    </Modal>
  )
}
