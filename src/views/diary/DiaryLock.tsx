import { useEffect, useState } from 'react'
import { Delete, Lock } from 'lucide-react'
import { Button, inputCls, Modal, useToast } from '../../components/ui'
import { checkCode, CODE_LENGTH, keepUnlocked, makeLock } from '../../lib/lock'
import { supabase } from '../../lib/cloud'
import { useApp } from '../../state/AppContext'
import { useCloud } from '../../state/CloudContext'

/** Teclado de números con los puntitos del código. */
function Keypad({ value, onChange, error, dark }: { value: string; onChange: (v: string) => void; error?: boolean; dark?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key) && value.length < CODE_LENGTH) onChange(value + e.key)
      if (e.key === 'Backspace') onChange(value.slice(0, -1))
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [value, onChange])

  const key = `grid h-16 w-16 place-items-center rounded-full text-[26px] font-semibold transition active:scale-90 ${dark ? 'bg-white/10 text-white active:bg-white/25' : 'bg-cream text-ink active:bg-lilac'}`
  return (
    <div>
      <div className={`flex justify-center gap-4 ${error ? 'animate-shake' : ''}`} aria-label={`${value.length} de ${CODE_LENGTH} cifras`}>
        {Array.from({ length: CODE_LENGTH }, (_, i) => (
          <span
            key={i}
            className={`h-4 w-4 rounded-full border-2 transition ${
              i < value.length ? (dark ? 'border-white bg-white' : 'border-ink bg-ink') : dark ? 'border-white/50' : 'border-ink/30'
            } ${error ? '!border-rose-400 !bg-rose-400' : ''}`}
          />
        ))}
      </div>
      <div className="mx-auto mt-7 grid w-fit grid-cols-3 gap-4">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
          <button key={n} type="button" className={key} onClick={() => value.length < CODE_LENGTH && onChange(value + n)}>
            {n}
          </button>
        ))}
        <span />
        <button type="button" className={key} onClick={() => value.length < CODE_LENGTH && onChange(value + '0')}>
          0
        </button>
        <button type="button" aria-label="Borrar" className={`grid h-16 w-16 place-items-center rounded-full ${dark ? 'text-white/80' : 'text-muted'}`} onClick={() => onChange(value.slice(0, -1))}>
          <Delete size={24} />
        </button>
      </div>
    </div>
  )
}

/** Pantalla de candado: hay que poner el código para ver el diario. */
export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const { data, actions } = useApp()
  const cloud = useCloud()
  const toast = useToast()
  const lock = data.settings.diaryLock!
  const [code, setCode] = useState('')
  const [error, setError] = useState(false)
  const [forgot, setForgot] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (code.length !== CODE_LENGTH) return
    // Deja pintar el último punto antes de comprobar (tarda un momento).
    const t = window.setTimeout(() => {
      if (checkCode(lock, code)) {
        keepUnlocked()
        onUnlock()
      } else {
        setError(true)
        window.setTimeout(() => {
          setError(false)
          setCode('')
        }, 450)
      }
    }, 60)
    return () => window.clearTimeout(t)
  }, [code, lock, onUnlock])

  const resetWithAccount = async () => {
    const email = cloud.user?.email
    if (!supabase || !email || !password || busy) return
    setBusy(true)
    setMsg('')
    const { error: err } = await supabase.auth.signInWithPassword({ email, password })
    setBusy(false)
    if (err) return setMsg('Esa no es la contraseña de tu cuenta.')
    actions.setDiaryLock(null)
    keepUnlocked()
    toast({ emoji: '🔓', message: 'Código quitado. Puedes poner uno nuevo cuando quieras.' })
    onUnlock()
  }

  return (
    <div className="relative mx-auto max-w-md overflow-hidden rounded-[32px] bg-gradient-to-br from-[#6b2d3f] via-[#55203a] to-[#3a1428] px-6 pb-8 pt-10 text-center text-[#f6e7c1] shadow-[0_30px_60px_-30px_rgba(58,20,40,0.8)]">
      <div className="absolute inset-3 rounded-[24px] border-2 border-dashed border-[#f6e7c1]/20" />
      <div className="relative">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#f6e7c1]/15">
          <Lock size={28} />
        </span>
        <p className="mt-4 font-hand text-[40px] font-bold leading-none">Mi diario</p>
        {!forgot ? (
          <>
            <p className="mt-2 text-[14px] text-[#f6e7c1]/80">Pon tu código para abrirlo</p>
            <div className="mt-7">
              <Keypad value={code} onChange={setCode} error={error} dark />
            </div>
            <button onClick={() => setForgot(true)} className="mt-6 text-[13px] font-semibold text-[#f6e7c1]/70 underline-offset-2 hover:underline">
              ¿Lo has olvidado?
            </button>
          </>
        ) : cloud.user?.email ? (
          <div className="mt-4 text-left">
            <p className="text-center text-[14px] leading-relaxed text-[#f6e7c1]/85">Escribe la contraseña de tu cuenta de LIFE RESET y quitaremos el código del diario.</p>
            <input
              type="password"
              autoComplete="current-password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && resetWithAccount()}
              placeholder="Contraseña de tu cuenta"
              className={`${inputCls} mt-4`}
            />
            {msg && <p className="mt-2 text-[13px] font-semibold text-rose-300">{msg}</p>}
            <button onClick={resetWithAccount} disabled={!password || busy} className="mt-3 h-12 w-full rounded-2xl bg-[#f6e7c1] text-[15px] font-extrabold text-[#55203a] disabled:opacity-50">
              {busy ? 'Comprobando…' : 'Quitar el código'}
            </button>
            <button onClick={() => setForgot(false)} className="mt-3 w-full text-[13px] font-semibold text-[#f6e7c1]/70">
              Volver
            </button>
          </div>
        ) : (
          <div className="mt-4">
            <p className="text-[14px] leading-relaxed text-[#f6e7c1]/85">
              Sin cuenta no se puede recuperar: es justo lo que impide que otra persona lo abra. Si creas una cuenta en este móvil, la próxima vez podrás quitar el código con la contraseña de tu cuenta.
            </p>
            <button onClick={() => setForgot(false)} className="mt-5 text-[13px] font-semibold text-[#f6e7c1]/70">
              Volver
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/** Poner, cambiar o quitar el código del diario. */
export function LockSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, actions } = useApp()
  const cloud = useCloud()
  const toast = useToast()
  const has = !!data.settings.diaryLock
  const [step, setStep] = useState<'menu' | 'new' | 'repeat'>('menu')
  const [first, setFirst] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState(false)

  useEffect(() => {
    if (open) {
      setStep(has ? 'menu' : 'new')
      setFirst('')
      setCode('')
    }
  }, [open, has])

  useEffect(() => {
    if (code.length !== CODE_LENGTH) return
    const t = window.setTimeout(() => {
      if (step === 'new') {
        setFirst(code)
        setCode('')
        setStep('repeat')
      } else if (step === 'repeat') {
        if (code === first) {
          actions.setDiaryLock(makeLock(code))
          keepUnlocked()
          toast({ emoji: '🔒', message: 'Listo. Tu diario ya tiene código.' })
          onClose()
        } else {
          setError(true)
          window.setTimeout(() => {
            setError(false)
            setCode('')
            setFirst('')
            setStep('new')
          }, 450)
        }
      }
    }, 60)
    return () => window.clearTimeout(t)
  }, [code, step, first, actions, onClose, toast])

  return (
    <Modal open={open} onClose={onClose} title={has ? 'Código del diario' : 'Proteger mi diario'}>
      {step === 'menu' ? (
        <div className="space-y-2">
          <p className="mb-3 text-[14px] text-muted">Tu diario pide un código para abrirse. Se cierra solo un minuto después de salir de él.</p>
          <Button className="w-full" onClick={() => setStep('new')}>
            Cambiar el código
          </Button>
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              actions.setDiaryLock(null)
              toast({ emoji: '🔓', message: 'Código quitado' })
              onClose()
            }}
          >
            Quitar el código
          </Button>
        </div>
      ) : (
        <div className="pb-2 text-center">
          <p className="text-[15px] font-bold text-ink">{step === 'new' ? `Elige un código de ${CODE_LENGTH} cifras` : 'Repítelo para confirmar'}</p>
          <p className="mb-6 mt-1 text-[13px] text-muted">
            {step === 'new'
              ? cloud.user
                ? 'Si lo olvidas, podrás quitarlo con la contraseña de tu cuenta.'
                : 'Ojo: sin cuenta, si lo olvidas no se puede recuperar.'
              : error
                ? 'No coinciden. Vuelve a empezar.'
                : ' '}
          </p>
          <Keypad value={code} onChange={setCode} error={error} />
        </div>
      )}
    </Modal>
  )
}
