import { useEffect, useState } from 'react'
import { Check, Download, Monitor, Moon, Sun } from 'lucide-react'
import type { Accent, Theme } from '../lib/types'
import { useApp } from '../state/AppContext'
import { useInstall } from '../lib/install'
import { AccountSection } from './AccountSection'
import type { AuthMode } from './AuthSheet'
import { Logo } from './Logo'
import { inputCls, Label, Modal, Segmented, useToast } from './ui'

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
  const s = data.settings
  const [name, setName] = useState(s.userName)

  useEffect(() => {
    if (!open) return
    setName(s.userName)
  }, [open, s.userName])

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

      <InstallCard />

      <div className="mt-6 flex flex-col items-center gap-2">
        <Logo height={34} />
        <p className="text-[12px] font-semibold text-muted">Your life, one reset at a time.</p>
      </div>
    </Modal>
  )
}

const HOW: Record<'ios' | 'android' | 'desktop', string[]> = {
  ios: ['Abre esta web en Safari', 'Toca el botón Compartir (el cuadrado con la flecha ↑)', 'Elige “Añadir a pantalla de inicio”'],
  android: ['Toca el menú ⋮ de arriba a la derecha', 'Elige “Instalar app” o “Añadir a pantalla de inicio”'],
  desktop: ['En Chrome o Edge, pulsa el icono de instalar en la barra de direcciones (⊕)', 'O menú ⋮ → “Instalar LIFE RESET”'],
}

function InstallCard() {
  const inst = useInstall()
  const toast = useToast()
  const [help, setHelp] = useState(false)

  if (inst.installed) {
    return (
      <div className="mt-6 flex items-center gap-3 rounded-2xl bg-lilac/50 p-4 text-[13px] font-semibold text-ink">
        <Check size={18} /> Ya la tienes en tu pantalla de inicio
      </div>
    )
  }

  const onClick = async () => {
    if (inst.canPrompt) {
      if (await inst.prompt()) toast({ message: '¡Lista! Ya la tienes en tu pantalla de inicio', emoji: '📲' })
    } else setHelp((h) => !h)
  }

  return (
    <div className="mt-6">
      <button
        onClick={onClick}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-ink px-4 py-3.5 text-[14px] font-bold text-cream transition active:scale-[0.98]"
      >
        <Download size={18} /> Añadir a la pantalla de inicio
      </button>
      {help && (
        <ol className="mt-3 list-decimal space-y-1 rounded-2xl bg-lilac/50 py-3 pl-9 pr-4 text-[12.5px] leading-relaxed text-ink/85">
          {HOW[inst.platform].map((t) => <li key={t}>{t}</li>)}
        </ol>
      )}
    </div>
  )
}
