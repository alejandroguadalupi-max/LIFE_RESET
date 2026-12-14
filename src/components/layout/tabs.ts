import { BookHeart, Leaf, Sun, Target, Trophy, Zap, type LucideIcon } from 'lucide-react'

export type TabId = 'hoy' | 'habitos' | 'dopamina' | 'liga' | 'diario' | 'metas' | 'tu'

/** Pestañas de la barra. «Tú» se abre desde la racha de arriba. */
export const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: 'hoy', label: 'Hoy', icon: Sun },
  { id: 'habitos', label: 'Hábitos', icon: Leaf },
  { id: 'dopamina', label: 'Dopamina', icon: Zap },
  { id: 'liga', label: 'Liga', icon: Trophy },
  { id: 'diario', label: 'Diario', icon: BookHeart },
  { id: 'metas', label: 'Metas', icon: Target },
]

export const isTab = (v: string): v is TabId => v === 'tu' || TABS.some((t) => t.id === v)
