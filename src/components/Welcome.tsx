import { useState } from 'react'
import { ArrowRight, CloudUpload } from 'lucide-react'
import { useApp } from '../state/AppContext'
import { useCloud } from '../state/CloudContext'
import type { AuthMode } from './AuthSheet'
import { LogoMark } from './Logo'
import { Button, inputCls, Modal } from './ui'

const STEPS = [
  ['🌿', 'Hábitos y tareas de cada día'],
  ['🎯', 'Metas para tu semana y tu vida'],
  ['📸', 'Tu diario con una foto cada día'],
  ['🏆', 'Logros, niveles y tu progreso real'],
]

export function Welcome({ onAuth }: { onAuth: (m: AuthMode) => void }) {
  const { actions } = useApp()
  const cloud = useCloud()
  const [name, setName] = useState('')
  return (
    <Modal open title="">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          actions.finishOnboarding(name)
        }}
      >
        <div className="flex justify-center">
          <LogoMark size={60} />
        </div>
        <h2 className="mt-4 text-center text-[26px] font-extrabold leading-tight tracking-tight text-ink">
          Tu vida, organizada
          <br />
          en 5 minutos al día
        </h2>
        <p className="mt-1.5 text-center text-sm text-muted">Your life, one reset at a time.</p>

        <ul className="mt-5 grid grid-cols-2 gap-2">
          {STEPS.map(([emoji, text]) => (
            <li key={text} className="rounded-2xl bg-cream px-3 py-3 text-[13px] font-semibold leading-snug text-ink">
              <span className="mb-1 block text-xl">{emoji}</span>
              {text}
            </li>
          ))}
        </ul>

        <label className="mt-5 block">
          <span className="text-[13px] font-semibold text-ink">
            ¿Cómo te llamamos? <span className="font-normal text-muted">(opcional)</span>
          </span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="Tu nombre" className={`${inputCls} mt-1.5`} />
        </label>

        {cloud.enabled ? (
          <>
            <Button
              type="button"
              className="mt-5 w-full"
              onClick={() => {
                actions.finishOnboarding(name)
                onAuth('signup')
              }}
            >
              <CloudUpload size={17} /> Crear mi cuenta gratis
            </Button>
            <Button type="submit" variant="ghost" className="mt-2 w-full">
              Empezar sin cuenta <ArrowRight size={17} />
            </Button>
            <p className="mt-3 text-center text-[13px] text-muted">
              ¿Ya tienes cuenta?{' '}
              <button type="button" className="font-semibold text-lavender-dark" onClick={() => onAuth('signin')}>
                Inicia sesión
              </button>
            </p>
            <p className="mt-2 text-center text-[11px] text-muted">Con cuenta, todo se guarda solo en la nube y lo tienes en el móvil y en el ordenador.</p>
          </>
        ) : (
          <>
          <Button type="submit" className="mt-5 w-full">
            Empezar mi reset <ArrowRight size={17} />
          </Button>
          <p className="mt-3 text-center text-[11px] text-muted">Sin cuentas. Te dejamos unos hábitos de ejemplo para empezar. Tus datos se quedan en este dispositivo.</p>
          </>
        )}
      </form>
    </Modal>
  )
}
