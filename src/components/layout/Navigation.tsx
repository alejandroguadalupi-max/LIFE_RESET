import { Flame, Settings } from 'lucide-react'
import { computeStreak } from '../../lib/stats'
import { useApp } from '../../state/AppContext'
import { Logo } from '../Logo'
import { TABS, type TabId } from './tabs'
import { useFriendsToday } from '../../views/league/friendsToday'

/** Punto rojo en Liga si hoy aún te falta jugar el reto o subir tu foto. */
function LeagueDot() {
  const ft = useFriendsToday()
  if (!ft || ft.leagues === 0 || (ft.me.played && ft.me.posted)) return null
  return <span aria-label="Tienes cosas pendientes hoy" className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-cream" />
}

/** Barra superior: logo, pestañas (en pantallas grandes) y ajustes. */
export function TopBar({ tab, onTab, onSettings }: { tab: TabId; onTab: (t: TabId) => void; onSettings: () => void }) {
  return (
    <div className="sticky top-0 z-30 -mx-4 bg-cream/80 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur-xl sm:-mx-8 sm:px-8 sm:pt-5">
      <div className="flex items-center justify-between gap-3">
        <button onClick={() => onTab('hoy')} aria-label="Ir a Hoy">
          <Logo />
        </button>
        <nav className="hidden rounded-2xl bg-surface p-1 shadow-[0_1px_2px_rgba(39,39,42,0.05)] md:flex" aria-label="Secciones">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => onTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[14px] font-semibold transition ${tab === id ? 'bg-lilac text-lavender-dark' : 'text-muted hover:text-ink'}`}
            >
              <span className="relative">
                <Icon size={16} />
                {id === 'liga' && <LeagueDot />}
              </span>
              {label}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <StreakChip active={tab === 'tu'} onClick={() => onTab('tu')} />
          <button onClick={onSettings} aria-label="Ajustes" className="grid h-10 w-10 place-items-center rounded-full bg-surface text-muted shadow-[0_1px_2px_rgba(39,39,42,0.06)] transition hover:text-lavender-dark">
            <Settings size={19} />
          </button>
        </div>
      </div>
    </div>
  )
}

/** Tu racha de días entrando: abre «Tú». */
function StreakChip({ active, onClick }: { active: boolean; onClick: () => void }) {
  const { data, today } = useApp()
  const streak = computeStreak(data.visits, today)
  return (
    <button
      onClick={onClick}
      aria-label={`Tú: ${streak} ${streak === 1 ? 'día seguido' : 'días seguidos'}`}
      aria-current={active ? 'page' : undefined}
      className={`flex h-10 items-center gap-1 rounded-full px-3.5 text-[14px] font-extrabold tabular-nums shadow-[0_1px_2px_rgba(39,39,42,0.06)] transition ${active ? 'bg-orange-100 text-orange-600' : 'bg-surface text-orange-500 hover:bg-orange-50'}`}
    >
      <Flame size={16} fill="currentColor" /> {streak}
    </button>
  )
}

/** Barra de pestañas inferior (móvil y tablet). */
export function TabBar({ tab, onTab }: { tab: TabId; onTab: (t: TabId) => void }) {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-black/[0.05] bg-surface/85 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl md:hidden"
      aria-label="Secciones"
    >
      <div className="mx-auto flex max-w-md justify-between">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id
          return (
            <button
              key={id}
              onClick={() => onTab(id)}
              aria-current={active ? 'page' : undefined}
              className="flex flex-1 flex-col items-center gap-0.5 py-1 transition active:scale-95"
            >
              <span className={`grid h-8 w-14 place-items-center rounded-full transition-colors ${active ? 'bg-lilac text-lavender-dark' : 'text-muted'}`}>
                <span className="relative">
                  <Icon size={20} strokeWidth={active ? 2.4 : 2} />
                  {id === 'liga' && <LeagueDot />}
                </span>
              </span>
              <span className={`text-[11px] font-semibold ${active ? 'text-lavender-dark' : 'text-muted'}`}>{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
