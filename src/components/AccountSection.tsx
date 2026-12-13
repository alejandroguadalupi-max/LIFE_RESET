import { Cloud, CloudCheck, CloudOff, CloudUpload, History, LogOut, RefreshCw, Trash2, UserRound } from 'lucide-react'
import { useCloud, type CloudStatus } from '../state/CloudContext'
import type { AuthMode } from './AuthSheet'
import { Label, useConfirm, useToast } from './ui'

const timeAgo = (d: Date | null) => {
  if (!d) return ''
  const s = Math.round((Date.now() - d.getTime()) / 1000)
  if (s < 45) return 'ahora mismo'
  const m = Math.round(s / 60)
  if (m < 60) return `hace ${m} min`
  return `a las ${d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`
}

export function statusText(status: CloudStatus, lastSync: Date | null) {
  switch (status) {
    case 'syncing':
      return 'Guardando…'
    case 'synced':
      return `Todo guardado en la nube · ${timeAgo(lastSync)}`
    case 'offline':
      return 'Sin conexión: se guardará al volver internet'
    case 'error':
      return 'No se pudo sincronizar. Lo reintentamos solos.'
    default:
      return ''
  }
}

/** Indicador de la nube en la barra superior. */
export function CloudBadge({ onAuth, onSettings }: { onAuth: (m: AuthMode) => void; onSettings: () => void }) {
  const { enabled, loading, user, status } = useCloud()
  if (!enabled || loading) return null
  if (!user) {
    return (
      <button
        onClick={() => onAuth('signup')}
        className="flex h-10 items-center gap-1.5 rounded-full bg-lavender px-3.5 text-[13px] font-bold text-white shadow-[0_6px_16px_-6px_color-mix(in_oklab,var(--color-lavender)_90%,transparent)] transition hover:bg-lavender-dark active:scale-95"
      >
        <CloudUpload size={17} /> <span className="hidden min-[380px]:inline">Guardar</span>
      </button>
    )
  }
  const Icon = status === 'synced' ? CloudCheck : status === 'offline' || status === 'error' ? CloudOff : Cloud
  const color = status === 'synced' ? 'text-mint-dark' : status === 'offline' || status === 'error' ? 'text-amber-500' : 'text-lavender animate-pulse'
  return (
    <button
      onClick={onSettings}
      title={statusText(status, null).split(' · ')[0]}
      className={`grid h-10 w-10 place-items-center rounded-full bg-surface shadow-[0_1px_2px_rgba(39,39,42,0.06)] transition hover:bg-lilac/40 ${color}`}
    >
      <Icon size={19} />
    </button>
  )
}

/** Bloque "Tu cuenta" en Ajustes. */
export function AccountSection({ onAuth, onDone }: { onAuth: (m: AuthMode) => void; onDone: () => void }) {
  const cloud = useCloud()
  const confirm = useConfirm()
  const toast = useToast()
  if (!cloud.enabled) return null

  const rowCls = 'flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-[14px] font-semibold text-ink transition hover:bg-cream'

  const backupCard = cloud.backup && (
    <div className="mt-3 rounded-2xl border border-black/[0.06] p-3">
      <p className="flex items-center gap-2 text-[13px] font-semibold text-ink">
        <History size={16} className="text-lavender" /> Copia guardada al sincronizar
      </p>
      <p className="mt-1 text-[12px] text-muted">
        Del {new Date(cloud.backup.savedAt).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}. Son los datos que no elegiste.
      </p>
      <div className="mt-2 flex gap-2">
        <button
          className="rounded-full bg-lilac px-3 py-1.5 text-[12px] font-bold text-lavender-dark"
          onClick={async () => {
            const ok = await confirm({ title: '¿Usar esa copia?', message: 'Sustituirá los datos actuales (que pasarán a ser la copia, por si quieres volver).', confirmLabel: 'Usar copia' })
            if (ok) {
              cloud.restoreBackup()
              toast({ emoji: '✨', message: 'Copia restaurada' })
              onDone()
            }
          }}
        >
          Usar esa copia
        </button>
        <button className="rounded-full px-3 py-1.5 text-[12px] font-semibold text-muted hover:bg-cream" onClick={cloud.dismissBackup}>
          Descartar
        </button>
      </div>
    </div>
  )

  if (!cloud.user) {
    return (
      <div className="mb-5">
        <div className="rounded-3xl bg-gradient-to-br from-lavender to-accent-deep p-4 text-white">
          <p className="flex items-center gap-2 text-[15px] font-bold">
            <CloudUpload size={19} /> Guarda tus datos en la nube
          </p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-white/85">Así no los pierdes nunca y puedes usar LIFE RESET en el móvil y en el ordenador a la vez.</p>
          <div className="mt-3 flex gap-2">
            <button onClick={() => onAuth('signup')} className="flex-1 rounded-full bg-surface py-2.5 text-[13px] font-bold text-lavender-dark active:scale-[0.98]">
              Crear cuenta
            </button>
            <button onClick={() => onAuth('signin')} className="flex-1 rounded-full bg-white/15 py-2.5 text-[13px] font-bold text-white hover:bg-white/25 active:scale-[0.98]">
              Iniciar sesión
            </button>
          </div>
        </div>
        {backupCard}
      </div>
    )
  }

  const bad = cloud.status === 'offline' || cloud.status === 'error'

  return (
    <div className="mb-5">
      <Label>Tu cuenta</Label>
      <div className="rounded-2xl bg-cream/60 p-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lilac text-lavender-dark">
            <UserRound size={19} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-bold text-ink">{cloud.user.email}</p>
            <p className={`text-[12px] ${bad ? 'text-amber-600' : cloud.status === 'synced' ? 'text-mint-dark' : 'text-muted'}`}>{statusText(cloud.status, cloud.lastSync)}</p>
          </div>
        </div>
      </div>
      <button className={`${rowCls} mt-1`} onClick={cloud.syncNow}>
        <RefreshCw size={18} className={`text-lavender ${cloud.status === 'syncing' ? 'animate-spin' : ''}`} /> Sincronizar ahora
      </button>
      <button
        className={rowCls}
        onClick={async () => {
          const ok = await confirm({ title: '¿Cerrar sesión?', message: 'Tus datos siguen guardados en tu cuenta. Se quitarán de este dispositivo hasta que vuelvas a entrar.', confirmLabel: 'Cerrar sesión' })
          if (ok) {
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
            message: 'Se eliminarán tu cuenta y todos tus datos de la nube y de este dispositivo. No se puede deshacer.',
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
      {backupCard}
    </div>
  )
}
