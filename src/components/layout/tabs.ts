import { BookHeart, Leaf, Sparkles, Sun, Target, type LucideIcon } from 'lucide-react'

export type TabId = 'hoy' | 'habitos' | 'diario' | 'metas' | 'tu'

export const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: 'hoy', label: 'Hoy', icon: Sun },
  { id: 'habitos', label: 'Hábitos', icon: Leaf },
  { id: 'diario', label: 'Diario', icon: BookHeart },
  { id: 'metas', label: 'Metas', icon: Target },
  { id: 'tu', label: 'Tú', icon: Sparkles },
]

export const isTab = (v: string): v is TabId => TABS.some((t) => t.id === v)
