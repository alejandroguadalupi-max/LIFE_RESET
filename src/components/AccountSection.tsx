import { LogIn, LogOut, Trash2, UserPlus, UserRound } from 'lucide-react'
import { useCloud } from '../state/CloudContext'
import type { AuthMode } from './AuthSheet'
import { Label, useConfirm, useToast } from './ui'

/** Bloque "Tu cuenta" en Ajustes. */
export function AccountSection({ onAuth, onDone }: { onAuth: (m: AuthMode) => void; onDone: () => void }) {
  const cloud = useCloud()
  const confirm = useConfirm()
  const toast = useToast()
  if (!cloud.enabled) return null

  const rowCls = 'flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-[14px] font-semibold text-ink transition hover:bg-cream'

  if (!cloud.user) {
    return (
      <div className="mb-5">
        <Label>Tu cuenta</Label>
        <div className="flex gap-2">
          <button onClick={() => onAuth('signup')} className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-lavender py-3 text-[14px] font-bold text-white transition active:scale-[0.98]">
            <UserPlus size={16} /> Crear cuenta
          </button>
          <button onClick={() => onAuth('signin')} className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-lilac py-3 text-[14px] font-bold text-lavender-dark transition active:scale-[0.98]">
            <LogIn size={16} /> Iniciar sesión
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mb-5">
      <Label>Tu cuenta</Label>
      <div className="flex items-center gap-3 rounded-2xl bg-cream/60 p-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lilac text-lavender-dark">
          <UserRound size={19} />
        </span>
        <p className="min-w-0 truncate text-[14px] font-bold text-ink">{cloud.user.email}</p>
      </div>
      <button
        className={`${rowCls} mt-1`}
        onClick={async () => {
          if (await confirm({ title: '¿Cerrar sesión?', confirmLabel: 'Cerrar sesión' })) {
            onDone()
            await cloud.signOut()
          }
        }}
      >
        <LogOut size={18} className="text-lavender" /> Cerrar sesión
      </button>
      <button
        className={`${rowCls} text-rose-500 hover:bg-rose-50`}
        onClick={async () => {
          const ok = await confirm({
            title: '¿Borrar tu cuenta?',
            message: 'Se eliminarán tu cuenta y todos tus datos. No se puede deshacer.',
            confirmLabel: 'Borrar mi cuenta',
            danger: true,
          })
          if (!ok) return
          const err = await cloud.deleteAccount()
          if (err) return toast({ emoji: '⚠️', message: err })
          toast({ emoji: '👋', message: 'Cuenta borrada' })
          onDone()
        }}
      >
        <Trash2 size={18} /> Borrar mi cuenta
      </button>
    </div>
  )
}
