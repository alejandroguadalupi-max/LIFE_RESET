import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Download, Minus, Monitor, Moon, Plus, RotateCcw, Sun, Upload } from 'lucide-react'
import { todayKey } from '../lib/date'
import { normalize } from '../lib/logic'
import { parseAmount } from '../lib/money'
import type { Accent, AppData, Theme } from '../lib/types'
import { useApp } from '../state/AppContext'
import { useCloud } from '../state/CloudContext'
import { AccountSection } from './AccountSection'
import type { AuthMode } from './AuthSheet'
import { LogoMark } from './Logo'
import { inputCls, Label, Modal, Segmented, useConfirm, useToast } from './ui'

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
  const toast = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const s = data.settings
  const [name, setName] = useState(s.userName)
  const [budget, setBudget] = useState('')

  useEffect(() => {
    if (!open) return
    setName(s.userName)
    setBudget(s.monthlyBudget ? (s.monthlyBudget / 100).toString().replace('.', ',') : '')
  }, [open, s.userName, s.monthlyBudget])

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `life-reset-${todayKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast({ emoji: '💾', message: 'Copia de seguridad descargada' })
  }

  const importData = async (file: File) => {
    let parsed: AppData | null = null
    try {
      parsed = normalize(JSON.parse(await file.text()))
    } catch {
      parsed = null
    }
    if (!parsed) return toast({ emoji: '⚠️', message: 'Ese archivo no es una copia válida' })
    const ok = await confirm({ title: '¿Restaurar esta copia?', message: signedIn ? 'Sustituirá todos tus datos actuales, también en tu cuenta.' : 'Sustituirá todos los datos actuales de este dispositivo.', confirmLabel: 'Restaurar' })
    if (ok) {
      actions.replace({ ...parsed, onboarded: true })
      toast({ emoji: '✨', message: 'Datos restaurados' })
      onClose()
    }
  }

  const reset = async () => {
    const ok = await confirm({
      title: '¿Restablecer todos los datos?',
      message: signedIn
        ? 'Se borrarán hábitos, tareas, metas, diario, finanzas e historial, aquí y en tu cuenta. No se puede deshacer.'
        : 'Se borrarán hábitos, tareas, metas, diario, finanzas e historial de este dispositivo. No se puede deshacer.',
      confirmLabel: 'Borrar todo',
      danger: true,
    })
    if (ok) {
      actions.resetAll()
      onClose()
    }
  }

  const stepper = (value: number, onChange: (v: number) => void, label: string, step = 1) => (
    <div className="flex items-center gap-2">
      <button onClick={() => onChange(value - step)} aria-label={`Menos ${label}`} className="grid h-9 w-9 place-items-center rounded-full bg-cream hover:bg-lilac/60">
        <Minus size={15} />
      </button>
      <span className="w-10 text-center text-[15px] font-bold tabular-nums text-ink">{String(value).replace('.', ',')}</span>
      <button onClick={() => onChange(value + step)} aria-label={`Más ${label}`} className="grid h-9 w-9 place-items-center rounded-full bg-cream hover:bg-lilac/60">
        <Plus size={15} />
      </button>
    </div>
  )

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

      <div className="mt-5 space-y-3 rounded-2xl bg-cream/60 p-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[14px] font-medium text-ink">💧 Vasos de agua al día</span>
          {stepper(s.waterGoal, (v) => actions.updateSettings({ waterGoal: v }), 'vasos')}
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[14px] font-medium text-ink">😴 Horas de sueño objetivo</span>
          {stepper(s.sleepGoal, (v) => actions.updateSettings({ sleepGoal: v }), 'horas', 0.5)}
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-[14px] font-medium text-ink">🎧 Focus por defecto (min)</span>
          {stepper(s.focusMinutes, (v) => actions.updateSettings({ focusMinutes: v }), 'minutos', 5)}
        </div>
        <div>
          <span className="text-[14px] font-medium text-ink">💰 Presupuesto mensual (€)</span>
          <input
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            onBlur={() => {
              const cents = budget.trim() ? parseAmount(budget) : 0
              if (cents !== null) actions.updateSettings({ monthlyBudget: cents })
            }}
            inputMode="decimal"
            placeholder="Sin presupuesto"
            className={`${inputCls} mt-1.5 bg-surface`}
          />
        </div>
      </div>

      <details className="group mt-5 rounded-2xl bg-cream/60 px-3 py-1" open={!signedIn}>
        <summary className="flex cursor-pointer list-none items-center justify-between py-2.5 text-[13px] font-bold text-ink">
          {signedIn ? 'Avanzado: copias y restablecer' : 'Tus datos'}
          <ChevronDown size={16} className="text-muted transition group-open:rotate-180" />
        </summary>
        <p className="mb-2 text-[12px] leading-relaxed text-muted">
          {signedIn
            ? 'Se guardan solos en este dispositivo y en tu cuenta. También puedes descargar una copia cuando quieras.'
            : 'Se guardan automáticamente solo en este dispositivo. Descarga una copia de vez en cuando para no perder nada.'}
        </p>
        <button className={rowCls} onClick={exportData}>
          <Download size={18} className="text-lavender" /> Descargar copia de seguridad
        </button>
        <button className={rowCls} onClick={() => fileRef.current?.click()}>
          <Upload size={18} className="text-lavender" /> Restaurar una copia
        </button>
        <button className={`${rowCls} text-rose-500 hover:bg-rose-50`} onClick={reset}>
          <RotateCcw size={18} /> Restablecer todos los datos
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) importData(f)
            e.target.value = ''
          }}
        />
      </details>

      <div className="mt-5 rounded-2xl bg-lilac/50 p-4 text-[12px] leading-relaxed text-ink/80">
        <b className="text-ink">📲 Tenla siempre a mano:</b> en iPhone, toca Compartir → “Añadir a pantalla de inicio”. En Android, menú ⋮ → “Añadir a pantalla de inicio”.
      </div>

      <p className="mt-5 flex items-center justify-center gap-2 text-[12px] font-semibold text-muted">
        <LogoMark size={18} /> Your life, one reset at a time.
      </p>
    </Modal>
  )
}
