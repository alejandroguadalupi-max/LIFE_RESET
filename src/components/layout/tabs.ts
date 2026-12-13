import { BookHeart, Leaf, Sparkles, Sun, Target, Zap, type LucideIcon } from 'lucide-react'

export type TabId = 'hoy' | 'habitos' | 'dopamina' | 'diario' | 'metas' | 'tu'

export const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: 'hoy', label: 'Hoy', icon: Sun },
  { id: 'habitos', label: 'Hábitos', icon: Leaf },
  { id: 'dopamina', label: 'Dopamina', icon: Zap },
  { id: 'diario', label: 'Diario', icon: BookHeart },
  { id: 'metas', label: 'Metas', icon: Target },
  { id: 'tu', label: 'Tú', icon: Sparkles },
]

export const isTab = (v: string): v is TabId => TABS.some((t) => t.id === v)
