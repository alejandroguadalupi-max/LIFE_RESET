import { useState } from 'react'
import { Plus } from 'lucide-react'

export function AddInput({ placeholder, onAdd, maxLength = 80, label }: { placeholder: string; onAdd: (v: string) => void; maxLength?: number; label: string }) {
  const [value, setValue] = useState('')
  const canAdd = value.trim().length > 0
  return (
    <form
      className="flex items-center gap-2 rounded-2xl bg-cream p-1.5 pl-4 ring-1 ring-black/[0.04] transition focus-within:bg-surface focus-within:ring-2 focus-within:ring-lavender/50"
      onSubmit={(e) => {
        e.preventDefault()
        if (!canAdd) return
        onAdd(value)
        setValue('')
      }}
    >
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        aria-label={label}
        enterKeyHint="done"
        className="min-w-0 flex-1 bg-transparent py-2 text-[15px] text-ink outline-none placeholder:text-muted/80"
      />
      <button
        type="submit"
        disabled={!canAdd}
        aria-label={label}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-lavender text-white transition hover:bg-lavender-dark active:scale-90 disabled:bg-lilac disabled:text-lavender/70"
      >
        <Plus size={18} strokeWidth={2.5} />
      </button>
    </form>
  )
}
