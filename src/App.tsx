import { useEffect, useRef, useState } from 'react'
import { useCelebrate } from './components/Confetti'
import { TabBar, TopBar } from './components/layout/Navigation'
import { isTab, type TabId } from './components/layout/tabs'
import { AuthSheet, NewPasswordSheet, type AuthMode } from './components/AuthSheet'
import { SettingsSheet } from './components/SettingsSheet'
import { QuickAdd } from './components/QuickAdd'
import { ThemeManager } from './components/ThemeManager'
import { EventsPopup } from './components/EventsPopup'
import { useToast } from './components/ui'
import { Welcome } from './components/Welcome'
import { dayScore } from './lib/stats'
import { useApp } from './state/AppContext'
import { useCloud } from './state/CloudContext'
import { DiaryView } from './views/diary/DiaryView'
import { DopamineView } from './views/dopamine/DopamineView'
import { MetasView } from './views/goals/MetasView'
import { HabitsView } from './views/habits/HabitsView'
import { TodayView } from './views/today/TodayView'
import { YouView } from './views/you/YouView'
import { INVITE_KEY, LeagueView } from './views/league/LeagueView'
import { DayReporter } from './views/league/dayReport'

// Enlace de invitación a una liga (?liga=CODIGO): se guarda y se abre la pestaña Liga.
const inviteCode = new URLSearchParams(window.location.search).get('liga')
if (inviteCode) {
  sessionStorage.setItem(INVITE_KEY, inviteCode.toUpperCase().slice(0, 12))
  const params = new URLSearchParams(window.location.search)
  params.delete('liga')
  const q = params.toString()
  history.replaceState(null, '', `${window.location.pathname}${q ? `?${q}` : ''}#liga`)
}

const readHash = (): TabId => {
  const h = window.location.hash.slice(1)
  if (h === 'dinero') return 'metas' // enlace antiguo
  return isTab(h) ? h : 'hoy'
}

export default function App() {
  const { data } = useApp()
  const [tab, setTab] = useState<TabId>(readHash)
  const [settings, setSettings] = useState(false)
  const [auth, setAuth] = useState<AuthMode | null>(null)
  const cloud = useCloud()

  // La pestaña vive en la URL (#dinero…): el botón "atrás" del móvil funciona y al recargar sigues donde estabas.
  useEffect(() => {
    const onHash = () => setTab(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = (t: TabId) => {
    if (t !== tab) window.location.hash = t === 'hoy' ? '' : t
    if (t === 'hoy' && window.location.hash) history.replaceState(null, '', window.location.pathname)
    setTab(t)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-dvh bg-cream">
      <main className={`mx-auto max-w-5xl px-4 sm:px-8 md:pb-16 ${tab === 'dopamina' ? 'pb-24' : 'pb-32'}`}>
        <TopBar tab={tab} onTab={go} onSettings={() => setSettings(true)} />
        <div key={tab} className="pt-3">
          {tab === 'hoy' && <TodayView go={go} />}
          {tab === 'habitos' && <HabitsView />}
          {tab === 'dopamina' && <DopamineView onAuth={() => setAuth('signup')} />}
          {tab === 'liga' && <LeagueView onAuth={setAuth} goHabits={() => go('hoy')} goDiary={() => go('diario')} />}
          {tab === 'diario' && <DiaryView />}
          {tab === 'metas' && <MetasView />}
          {tab === 'tu' && <YouView />}
        </div>
      </main>
      <TabBar tab={tab} onTab={go} />
      <PerfectDayWatcher />
      <DayReporter />
      <ThemeManager />
      {data.onboarded && tab !== 'dopamina' && <QuickAdd go={go} />}
      <EventsPopup />
      <SettingsSheet open={settings} onClose={() => setSettings(false)} onAuth={setAuth} />
      {!data.onboarded && !auth && !cloud.loading && <Welcome onAuth={setAuth} />}
      <AuthSheet open={!!auth} initialMode={auth ?? 'signup'} onClose={() => setAuth(null)} />
      <NewPasswordSheet />
    </div>
  )
}

/** Celebra cuando la puntuación del día llega al 100 %, esté en la pestaña que esté. */
function PerfectDayWatcher() {
  const { data, today } = useApp()
  const celebrate = useCelebrate()
  const toast = useToast()
  const score = dayScore(data, today).score
  const prev = useRef({ score, today })

  useEffect(() => {
    if (prev.current.today === today && prev.current.score < 1 && score >= 1) {
      celebrate()
      toast({ emoji: '🌟', message: '¡Día perfecto! Lo has completado todo.' })
    }
    prev.current = { score, today }
  }, [score, today, celebrate, toast])

  return null
}
