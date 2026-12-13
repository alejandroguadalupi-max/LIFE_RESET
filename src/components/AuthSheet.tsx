import { useEffect, useState, type FormEvent } from 'react'
import { Eye, EyeOff, Loader2, MailCheck } from 'lucide-react'
import { useCloud } from '../state/CloudContext'
import { LogoMark } from './Logo'
import { Button, inputCls, Modal, useToast } from './ui'

export type AuthMode = 'signup' | 'signin' | 'reset'

const TITLES: Record<AuthMode, string> = {
  signup: 'Crea tu cuenta',
  signin: 'Inicia sesión',
  reset: 'Recuperar contraseña',
}

/** Registro, inicio de sesión y recuperación de contraseña. */
export function AuthSheet({ open, initialMode = 'signup', onClose }: { open: boolean; initialMode?: AuthMode; onClose: () => void }) {
  const cloud = useCloud()
  const toast = useToast()
  const [mode, setMode] = useState<AuthMode>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState<null | 'confirm' | 'reset'>(null)

  useEffect(() => {
    if (!open) return
    setMode(initialMode)
    setError(null)
    setSent(null)
    setPassword('')
    setShow(false)
  }, [open, initialMode])

  const switchMode = (m: AuthMode) => {
    setMode(m)
    setError(null)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setError(null)
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Escribe un email válido.')
    if (mode !== 'reset' && password.length < 6) return setError('La contraseña debe tener al menos 6 caracteres.')
    setBusy(true)
    try {
      if (mode === 'signin') {
        const err = await cloud.signIn(email, password)
        if (err) return setError(err)
        toast({ emoji: '☁️', message: '¡Hola de nuevo! Tus datos se están sincronizando' })
        onClose()
      } else if (mode === 'signup') {
        const { error: err, needsConfirm } = await cloud.signUp(email, password)
        if (err) return setError(err)
        if (needsConfirm) return setSent('confirm')
        toast({ emoji: '🎉', message: 'Cuenta creada. Tus datos ya están a salvo en la nube' })
        onClose()
      } else {
        const err = await cloud.sendReset(email)
        if (err) return setError(err)
        setSent('reset')
      }
    } finally {
      setBusy(false)
    }
  }

  if (sent) {
    return (
      <Modal open={open} onClose={onClose}>
        <div className="-mt-2 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-lilac text-lavender-dark">
            <MailCheck size={26} />
          </span>
          <h2 className="mt-4 text-xl font-extrabold text-ink">Revisa tu correo</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {sent === 'confirm' ? 'Te hemos enviado un enlace a ' : 'Si existe una cuenta, te hemos enviado un enlace para cambiar la contraseña a '}
            <b className="text-ink">{email.trim()}</b>.
            {sent === 'confirm' ? ' Ábrelo en este dispositivo para activar tu cuenta.' : ' Ábrelo en este dispositivo.'}
          </p>
          <p className="mt-2 text-[12px] text-muted">¿No llega? Mira en spam o promociones.</p>
          <Button className="mt-5 w-full" onClick={onClose}>
            Entendido
          </Button>
          {sent === 'confirm' && (
            <button className="mt-3 text-[13px] font-semibold text-lavender-dark" onClick={() => { setSent(null); switchMode('signin') }}>
              Ya lo he confirmado, iniciar sesión
            </button>
          )}
        </div>
      </Modal>
    )
  }

  return (
    <Modal open={open} onClose={onClose}>
      <form onSubmit={submit} className="-mt-2" noValidate>
        <div className="flex justify-center">
          <LogoMark size={44} />
        </div>
        <h2 className="mt-3 text-center text-[22px] font-extrabold tracking-tight text-ink">{TITLES[mode]}</h2>
        <p className="mx-auto mt-1 max-w-[18rem] text-center text-[13px] leading-relaxed text-muted">
          {mode === 'signup' && 'Guarda tu progreso en la nube y úsalo en el móvil y en el ordenador.'}
          {mode === 'signin' && 'Recupera tus hábitos, metas y finanzas en cualquier dispositivo.'}
          {mode === 'reset' && 'Te enviaremos un enlace para crear una contraseña nueva.'}
        </p>

        <label className="mt-5 block">
          <span className="text-[13px] font-semibold text-ink">Email</span>
          <input
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@email.com"
            className={`${inputCls} mt-1.5`}
            autoFocus
          />
        </label>

        {mode !== 'reset' && (
          <label className="mt-3 block">
            <span className="flex items-center justify-between text-[13px] font-semibold text-ink">
              Contraseña
              {mode === 'signin' && (
                <button type="button" className="text-[12px] font-semibold text-lavender-dark" onClick={() => switchMode('reset')}>
                  ¿La has olvidado?
                </button>
              )}
            </span>
            <div className="relative mt-1.5">
              <input
                type={show ? 'text' : 'password'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'Mínimo 6 caracteres' : 'Tu contraseña'}
                className={`${inputCls} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShow((v) => !v)}
                title={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-ink"
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>
        )}

        {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-[13px] font-medium text-rose-600">{error}</p>}

        <Button type="submit" className="mt-5 w-full" disabled={busy}>
          {busy && <Loader2 size={17} className="animate-spin" />}
          {mode === 'signup' ? 'Crear cuenta' : mode === 'signin' ? 'Entrar' : 'Enviar enlace'}
        </Button>

        <p className="mt-4 text-center text-[13px] text-muted">
          {mode === 'signup' ? (
            <>
              ¿Ya tienes cuenta?{' '}
              <button type="button" className="font-semibold text-lavender-dark" onClick={() => switchMode('signin')}>
                Inicia sesión
              </button>
            </>
          ) : mode === 'signin' ? (
            <>
              ¿Aún no tienes cuenta?{' '}
              <button type="button" className="font-semibold text-lavender-dark" onClick={() => switchMode('signup')}>
                Crea tu cuenta
              </button>
            </>
          ) : (
            <button type="button" className="font-semibold text-lavender-dark" onClick={() => switchMode('signin')}>
              Volver a iniciar sesión
            </button>
          )}
        </p>
        {mode === 'signup' && <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">Solo usamos tu email para tu cuenta. Nada de spam.</p>}
      </form>
    </Modal>
  )
}

/** Aparece al volver desde el email de "cambiar contraseña". */
export function NewPasswordSheet() {
  const cloud = useCloud()
  const toast = useToast()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (password.length < 6) return setError('La contraseña debe tener al menos 6 caracteres.')
    setBusy(true)
    const err = await cloud.updatePassword(password)
    setBusy(false)
    if (err) return setError(err)
    toast({ emoji: '🔐', message: 'Contraseña cambiada' })
  }

  return (
    <Modal open={cloud.recovery} onClose={cloud.endRecovery} title="Nueva contraseña">
      <form onSubmit={submit}>
        <input
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mínimo 6 caracteres"
          className={inputCls}
          autoFocus
        />
        {error && <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-[13px] font-medium text-rose-600">{error}</p>}
        <Button type="submit" className="mt-4 w-full" disabled={busy}>
          {busy && <Loader2 size={17} className="animate-spin" />}
          Guardar contraseña
        </Button>
      </form>
    </Modal>
  )
}
