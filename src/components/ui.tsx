import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

/* ---------- Modal / hoja ---------- */

export function Modal({
  open,
  onClose,
  children,
  title,
  wide,
}: {
  open: boolean
  onClose?: () => void
  children: ReactNode
  title?: string
  wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose?.()
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 animate-fade-in bg-[#0b0a10]/40 backdrop-blur-[3px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative max-h-[92dvh] w-full animate-sheet-up overflow-y-auto overscroll-contain rounded-t-[32px] bg-surface px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_20px_60px_-15px_rgba(39,39,42,0.3)] sm:rounded-[32px] sm:px-6 sm:pt-6 ${wide ? 'sm:max-w-lg' : 'sm:max-w-sm'}`}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-black/10 sm:hidden" />
        {(title || onClose) && (
          <div className="mb-4 flex items-center justify-between gap-3">
            {title ? <h2 className="text-lg font-bold text-ink">{title}</h2> : <span />}
            {onClose && (
              <button onClick={onClose} aria-label="Cerrar" className="-mr-1 rounded-full p-1.5 text-muted transition hover:bg-lilac/60 hover:text-ink">
                <X size={20} />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body,
  )
}

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' | 'soft-danger' | 'dark' }) {
  const styles = {
    primary: 'bg-lavender text-white shadow-[0_8px_20px_-8px_color-mix(in_oklab,var(--color-lavender)_90%,transparent)] hover:bg-lavender-dark',
    ghost: 'bg-lilac/60 text-ink hover:bg-lilac',
    danger: 'bg-rose-400 text-white hover:bg-rose-500',
    'soft-danger': 'bg-rose-50 text-rose-500 hover:bg-rose-100',
    dark: 'bg-ink text-cream hover:opacity-90',
  }[variant]
  return (
    <button
      {...props}
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-semibold transition active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 ${styles} ${className}`}
    />
  )
}

export const inputCls =
  'w-full rounded-2xl bg-cream px-4 py-3 text-[15px] text-ink outline-none ring-1 ring-black/[0.05] transition placeholder:text-muted/70 focus:bg-surface focus:ring-2 focus:ring-lavender/50'

export function Label({ children }: { children: ReactNode }) {
  return <p className="mb-1.5 text-[13px] font-semibold text-ink">{children}</p>
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-2xl bg-lilac/50 p-1" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-sm font-semibold transition ${
            value === o.value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ---------- Confirmación ---------- */

interface ConfirmOptions {
  title: string
  message?: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  /** false = no se cierra tocando fuera ni con Escape: hay que elegir una opción */
  dismissible?: boolean
}

const ConfirmContext = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => false)
export const useConfirm = () => useContext(ConfirmContext)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<(v: boolean) => void>(undefined)

  const confirm = useCallback((o: ConfirmOptions) => {
    setOpts(o)
    return new Promise<boolean>((resolve) => (resolver.current = resolve))
  }, [])

  const close = useCallback((v: boolean) => {
    resolver.current?.(v)
    setOpts(null)
  }, [])
  const cancel = useCallback(() => close(false), [close])

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal open={!!opts} onClose={opts?.dismissible === false ? undefined : cancel}>
        {opts && (
          <div className="-mt-2">
            <h2 className="pr-8 text-lg font-bold text-ink">{opts.title}</h2>
            {opts.message && <p className="mt-2 text-sm leading-relaxed text-muted">{opts.message}</p>}
            <div className={`mt-6 flex gap-3 ${opts.cancelLabel ? 'flex-col-reverse' : ''}`}>
              <Button variant="ghost" className="flex-1" onClick={cancel}>
                {opts.cancelLabel ?? 'Cancelar'}
              </Button>
              <Button variant={opts.danger ? 'danger' : 'primary'} className="flex-1" autoFocus onClick={() => close(true)}>
                {opts.confirmLabel ?? 'Aceptar'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </ConfirmContext.Provider>
  )
}

/* ---------- Avisos (toasts) ---------- */

interface ToastOptions {
  message: string
  emoji?: string
  action?: { label: string; onClick: () => void }
}

const ToastContext = createContext<(t: ToastOptions) => void>(() => {})
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastOptions & { key: number }) | null>(null)
  const timer = useRef<number>(undefined)

  const show = useCallback((t: ToastOptions) => {
    window.clearTimeout(timer.current)
    setToast({ ...t, key: Date.now() })
    timer.current = window.setTimeout(() => setToast(null), t.action ? 5000 : 3200)
  }, [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[60] flex justify-center px-4 sm:bottom-6"
        aria-live="polite"
      >
        {toast && (
          <div key={toast.key} className="pointer-events-auto flex max-w-sm animate-toast items-center gap-3 rounded-2xl bg-[#1c1b22] px-4 py-3 text-sm text-white shadow-xl ring-1 ring-white/10">
            {toast.emoji && <span className="text-lg leading-none">{toast.emoji}</span>}
            <span className="font-medium">{toast.message}</span>
            {toast.action && (
              <button
                className="ml-1 rounded-lg px-2 py-1 font-semibold text-lavender-light transition hover:bg-white/10"
                onClick={() => {
                  toast.action!.onClick()
                  setToast(null)
                }}
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  )
}
