import { Leaf, Sparkles, Sun, Target, Wallet, type LucideIcon } from 'lucide-react'

export type TabId = 'hoy' | 'habitos' | 'metas' | 'dinero' | 'tu'

export const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: 'hoy', label: 'Hoy', icon: Sun },
  { id: 'habitos', label: 'Hábitos', icon: Leaf },
  { id: 'metas', label: 'Metas', icon: Target },
  { id: 'dinero', label: 'Dinero', icon: Wallet },
  { id: 'tu', label: 'Tú', icon: Sparkles },
]

export const isTab = (v: string): v is TabId => TABS.some((t) => t.id === v)
