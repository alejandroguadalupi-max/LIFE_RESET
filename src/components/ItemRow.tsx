import { useEffect, useRef, useState } from 'react'
import { Check, Pencil, Star, Trash2 } from 'lucide-react'

interface Props {
  text: string
  done: boolean
  onToggle: () => void
  onEdit?: (text: string) => void
  onDelete: () => void
  maxLength?: number
  kind: string
  important?: boolean
  onToggleImportant?: () => void
}

/** Fila reutilizable: check + texto editable + acciones. Usada en tareas, objetivos y pasos. */
export function CheckCircle({ done, onClick, label, size = 28 }: { done: boolean; onClick: () => void; label: string; size?: number }) {
  return (
    <button
      onClick={onClick}
      role="checkbox"
      aria-checked={done}
      aria-label={label}
      style={{ width: size, height: size }}
      className={`grid shrink-0 place-items-center rounded-full border-2 transition-all duration-200 active:scale-90 ${
        done ? 'animate-pop border-mint bg-mint text-white' : 'border-lavender/45 bg-surface text-transparent hover:border-lavender hover:bg-lilac/40'
      }`}
    >
      <Check size={size * 0.55} strokeWidth={3.2} />
    </button>
  )
}

export function ItemRow({ text, done, onToggle, onEdit, onDelete, maxLength = 80, kind, important, onToggleImportant }: Props) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(text)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) inputRef.current?.select()
  }, [editing])

  const save = () => {
    if (draft.trim() && draft.trim() !== text) onEdit?.(draft)
    setEditing(false)
  }

  return (
    <li className="group flex animate-fade-up items-center gap-3 rounded-2xl px-2 py-1.5 transition-colors hover:bg-cream">
      <CheckCircle done={done} onClick={onToggle} label={`${done ? 'Desmarcar' : 'Completar'} ${kind}: ${text}`} />

      {editing ? (
        <input
          ref={inputRef}
          value={draft}
          maxLength={maxLength}
          aria-label={`Editar ${kind}`}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === 'Enter') save()
            if (e.key === 'Escape') {
              setDraft(text)
              setEditing(false)
            }
          }}
          enterKeyHint="done"
          className="min-w-0 flex-1 rounded-xl bg-surface px-3 py-1.5 text-[15px] text-ink outline-none ring-2 ring-lavender/50"
        />
      ) : (
        <button
          onClick={onToggle}
          className={`min-w-0 flex-1 break-words py-1.5 text-left text-[15px] transition-colors ${done ? 'text-muted line-through decoration-mint/70' : 'text-ink'}`}
        >
          {text}
        </button>
      )}

      {!editing && (
        <div className="flex shrink-0 items-center">
          {onToggleImportant && !done && (
            <button
              onClick={onToggleImportant}
              aria-label={`${important ? 'Quitar de importantes' : 'Marcar como importante'}: ${text}`}
              aria-pressed={important}
              className={`grid h-8 w-8 place-items-center rounded-full transition hover:bg-amber-50 ${important ? 'text-amber-400' : 'text-muted/50 hover:text-amber-400 sm:opacity-0 sm:group-hover:opacity-100'}`}
            >
              <Star size={16} fill={important ? 'currentColor' : 'none'} />
            </button>
          )}
          <div className="flex items-center transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
            {onEdit && (
              <button
                onClick={() => {
                  setDraft(text)
                  setEditing(true)
                }}
                aria-label={`Editar ${kind}: ${text}`}
                className="grid h-8 w-8 place-items-center rounded-full text-muted/70 transition hover:bg-lilac/60 hover:text-lavender-dark"
              >
                <Pencil size={15} />
              </button>
            )}
            <button
              onClick={onDelete}
              aria-label={`Eliminar ${kind}: ${text}`}
              className="grid h-8 w-8 place-items-center rounded-full text-muted/70 transition hover:bg-rose-50 hover:text-rose-500"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      )}
    </li>
  )
}
