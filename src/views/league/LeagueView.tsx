import { useCallback, useEffect, useState } from 'react'
import { LogOut, Plus, Send, UserMinus, Users } from 'lucide-react'
import { Card, PageTitle } from '../../components/Card'
import type { AuthMode } from '../../components/AuthSheet'
import { Button, inputCls, Label, Modal, useConfirm, useToast } from '../../components/ui'
import { diffDays } from '../../lib/date'
import {
  createLeague,
  errorText,
  inviteLink,
  joinLeague,
  kickMember,
  leagueStandings,
  leaveLeague,
  myLeagues,
  peekLeague,
  shareText,
  type LeagueSummary,
  type Player,
  type Standings,
} from '../../lib/social'
import { useCloud } from '../../state/CloudContext'
import { DailyGame } from './DailyGame'
import { useProfile } from './useProfile'
import { WrappedBanner } from './Wrapped'

export const INVITE_KEY = 'life-reset:invite'
const LEAGUE_EMOJIS = ['🏆', '🔥', '⚡', '🦁', '🚀', '🧠', '💪', '🎯', '👑', '🐺', '🌟', '🍕']
const fmt = (n: number) => n.toLocaleString('es-ES')

export function LeagueView({ onAuth, goHabits }: { onAuth: (m: AuthMode) => void; goHabits: () => void }) {
  const cloud = useCloud()
  const profile = useProfile()

  if (!cloud.enabled || !cloud.user) {
    return (
      <>
        <PageTitle title="Liga" />
        <div className="mx-auto max-w-xl space-y-4">
          <section className="rounded-[28px] bg-gradient-to-br from-[#1e1b4b] via-[#3b2a8a] to-[#7c3aed] p-6 text-white">
            <p className="text-[44px] leading-none">🏆</p>
            <h2 className="mt-4 text-[26px] font-extrabold leading-tight">Compite con tus amigos</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-white/85">
              Cada día, 3 preguntas curiosas en 1 minuto. Las mismas para todos. Crea una liga con tus amigos y a ver quién gana el año. El 31 de diciembre, tu resumen del año.
            </p>
            {cloud.enabled ? (
              <div className="mt-5 flex gap-2">
                <button onClick={() => onAuth('signup')} className="h-12 flex-1 rounded-2xl bg-white text-[15px] font-bold text-[#3b2a8a]">
                  Crear cuenta
                </button>
                <button onClick={() => onAuth('signin')} className="h-12 flex-1 rounded-2xl bg-white/15 text-[15px] font-bold">
                  Iniciar sesión
                </button>
              </div>
            ) : (
              <p className="mt-5 text-[13px] text-white/70">Muy pronto.</p>
            )}
          </section>
        </div>
      </>
    )
  }

  if (!profile.loaded) {
    return (
      <>
        <PageTitle title="Liga" />
        <div className="mx-auto h-40 max-w-xl animate-pulse rounded-[28px] bg-surface" />
      </>
    )
  }

  if (!profile.nickname && !profile.error) return <NicknameStep onSave={profile.save} />

  return <LeagueHome goHabits={goHabits} />
}

function NicknameStep({ onSave }: { onSave: (n: string) => Promise<string> }) {
  const [nick, setNick] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <>
      <PageTitle title="Liga" />
      <Card className="mx-auto max-w-xl">
        <h2 className="text-[20px] font-extrabold text-ink">¿Cómo quieres que te vean tus amigos?</h2>
        <p className="mt-1 text-[14px] text-muted">Es el nombre que saldrá en la clasificación.</p>
        <form
          className="mt-4"
          onSubmit={async (e) => {
            e.preventDefault()
            if (nick.trim().length < 2 || busy) return
            setBusy(true)
            setError('')
            try {
              await onSave(nick)
            } catch (err) {
              setError(errorText(err))
              setBusy(false)
            }
          }}
        >
          <input autoFocus value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} placeholder="Tu nombre o apodo" className={inputCls} />
          {error && <p className="mt-2 text-[13px] font-semibold text-rose-500">{error}</p>}
          <Button type="submit" className="mt-3 w-full" disabled={nick.trim().length < 2 || busy}>
            Continuar
          </Button>
        </form>
      </Card>
    </>
  )
}

function LeagueHome({ goHabits }: { goHabits: () => void }) {
  const toast = useToast()
  const [leagues, setLeagues] = useState<LeagueSummary[] | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [standings, setStandings] = useState<Standings | null>(null)
  const [sheet, setSheet] = useState<'create' | 'join' | null>(null)
  const [invite, setInvite] = useState<string | null>(() => sessionStorage.getItem(INVITE_KEY))
  const [error, setError] = useState('')

  const loadLeagues = useCallback(async (pick?: string) => {
    try {
      const ls = await myLeagues()
      setLeagues(ls)
      setError('')
      setSelected((cur) => pick ?? (cur && ls.some((l) => l.id === cur) ? cur : (ls[0]?.id ?? null)))
    } catch (e) {
      setLeagues([])
      setError(errorText(e))
    }
  }, [])

  const loadStandings = useCallback(async () => {
    if (!selected) return setStandings(null)
    try {
      setStandings(await leagueStandings(selected))
    } catch (e) {
      toast({ emoji: '⚠️', message: errorText(e) })
    }
  }, [selected, toast])

  useEffect(() => {
    loadLeagues()
  }, [loadLeagues])
  useEffect(() => {
    loadStandings()
  }, [loadStandings])

  const joined = (id: string) => {
    sessionStorage.removeItem(INVITE_KEY)
    setInvite(null)
    setSheet(null)
    loadLeagues(id)
  }

  return (
    <>
      <PageTitle title="Liga" />
      <div className="mx-auto grid max-w-5xl gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <WrappedBanner />
          {invite && <InviteCard code={invite} onJoined={joined} onDismiss={() => (sessionStorage.removeItem(INVITE_KEY), setInvite(null))} />}
          <DailyGame goHabits={goHabits} onFinished={loadStandings} />
        </div>
        <div className="space-y-4">
          {error && error !== 'Esto estará disponible muy pronto.' && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-[13px] font-semibold text-rose-600">{error}</p>}
          {leagues && leagues.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {leagues.map((l) => (
                <button
                  key={l.id}
                  onClick={() => setSelected(l.id)}
                  className={`shrink-0 rounded-full px-4 py-2 text-[14px] font-bold transition ${selected === l.id ? 'bg-ink text-cream' : 'bg-surface text-ink ring-1 ring-black/[0.06]'}`}
                >
                  {l.emoji} {l.name}
                </button>
              ))}
            </div>
          )}
          {leagues === null ? (
            <div className="h-48 animate-pulse rounded-[28px] bg-surface" />
          ) : leagues.length === 0 ? (
            <Card>
              <p className="text-[36px] leading-none">👥</p>
              <h2 className="mt-3 text-[20px] font-extrabold text-ink">Crea tu liga</h2>
              <p className="mt-1 text-[14px] leading-relaxed text-muted">Invita a tus amigos con un enlace. Cada uno juega el reto del día y gana quien más puntos tenga el 31 de diciembre.</p>
            </Card>
          ) : (
            standings && <StandingsCard s={standings} onChanged={() => loadLeagues()} onRefresh={loadStandings} />
          )}
          <div className="flex gap-2">
            <Button className="h-11 flex-1 text-[14px]" onClick={() => setSheet('create')}>
              <Plus size={16} /> Crear liga
            </Button>
            <Button variant="ghost" className="h-11 flex-1 text-[14px]" onClick={() => setSheet('join')}>
              <Users size={16} /> Unirme con código
            </Button>
          </div>
        </div>
      </div>
      <CreateLeagueSheet open={sheet === 'create'} onClose={() => setSheet(null)} onCreated={joined} />
      <JoinLeagueSheet open={sheet === 'join'} onClose={() => setSheet(null)} onJoined={joined} />
    </>
  )
}

function InviteCard({ code, onJoined, onDismiss }: { code: string; onJoined: (id: string) => void; onDismiss: () => void }) {
  const toast = useToast()
  const [info, setInfo] = useState<{ name: string; emoji: string; members: number } | null | undefined>(undefined)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    peekLeague(code)
      .then(setInfo)
      .catch(() => setInfo(null))
  }, [code])
  if (info === undefined) return null
  if (info === null) {
    return (
      <Card>
        <p className="text-[14px] text-muted">El enlace de invitación no es válido o la liga ya no existe.</p>
        <Button variant="ghost" className="mt-3 h-11 w-full" onClick={onDismiss}>
          Vale
        </Button>
      </Card>
    )
  }
  return (
    <Card className="ring-2 ring-lavender/50">
      <p className="text-[13px] font-semibold text-muted">Te han invitado a una liga</p>
      <p className="mt-1 text-[22px] font-extrabold text-ink">
        {info.emoji} {info.name}
      </p>
      <p className="text-[13px] text-muted">
        {info.members} {info.members === 1 ? 'jugador' : 'jugadores'}
      </p>
      <div className="mt-4 flex gap-2">
        <Button
          className="h-11 flex-1"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            try {
              const r = await joinLeague(code)
              toast({ emoji: '🏆', message: r.already ? 'Ya estabas en esta liga' : `Te has unido a ${r.name}` })
              onJoined(r.id)
            } catch (e) {
              toast({ emoji: '⚠️', message: errorText(e) })
              setBusy(false)
            }
          }}
        >
          Unirme
        </Button>
        <Button variant="ghost" className="h-11 flex-1" onClick={onDismiss}>
          Ahora no
        </Button>
      </div>
    </Card>
  )
}

function medal(rank: number) {
  return rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : String(rank)
}

function StandingsCard({ s, onChanged, onRefresh }: { s: Standings; onChanged: () => void; onRefresh: () => void }) {
  const toast = useToast()
  const confirm = useConfirm()
  const pending = s.players.filter((p) => !p.played_today)
  const daysLeft = diffDays(s.today, s.season_ends)

  // Puesto con empates: mismos puntos, mismo puesto.
  const ranks = s.players.map((p) => 1 + s.players.filter((o) => o.points > p.points).length)

  const invite = async () => {
    const r = await shareText(`Únete a mi liga «${s.league.name}» en LIFE RESET: un reto de 3 preguntas al día y a ver quién gana el año.\n${inviteLink(s.league.code)}`)
    if (r === 'copied') toast({ emoji: '📋', message: 'Enlace copiado. Pásaselo a tus amigos.' })
  }

  const leave = async () => {
    const ok = await confirm({ title: `¿Salir de «${s.league.name}»?`, message: 'Tus puntos dejarán de aparecer en esta liga.', confirmLabel: 'Salir', danger: true })
    if (!ok) return
    try {
      await leaveLeague(s.league.id)
      onChanged()
    } catch (e) {
      toast({ emoji: '⚠️', message: errorText(e) })
    }
  }

  const kick = async (p: Player) => {
    const ok = await confirm({ title: `¿Sacar a ${p.nickname} de la liga?`, confirmLabel: 'Sacar', danger: true })
    if (!ok) return
    try {
      await kickMember(s.league.id, p.id)
      onRefresh()
    } catch (e) {
      toast({ emoji: '⚠️', message: errorText(e) })
    }
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-[20px] font-extrabold text-ink">
            {s.league.emoji} {s.league.name}
          </h2>
          <p className="text-[13px] text-muted">
            Temporada {s.year} · {daysLeft === 0 ? 'último día' : `quedan ${daysLeft} ${daysLeft === 1 ? 'día' : 'días'}`}
          </p>
        </div>
        <button onClick={invite} className="flex shrink-0 items-center gap-1.5 rounded-full bg-lilac px-3.5 py-2 text-[13px] font-bold text-lavender-dark">
          <Send size={14} /> Invitar
        </button>
      </div>

      <ol className="mt-4 space-y-1.5">
        {s.players.map((p, i) => (
          <li key={p.id} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${p.me ? 'bg-lilac/70' : 'bg-cream'}`}>
            <span className="w-7 shrink-0 text-center text-[16px] font-extrabold tabular-nums text-ink">{medal(ranks[i])}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-bold text-ink">
                {p.nickname}
                {p.me && <span className="font-semibold text-muted"> (tú)</span>}
              </span>
              <span className="block text-[12px] text-muted">
                {p.played_today ? `Hoy: ${fmt(p.today_points ?? 0)}` : 'Hoy: sin jugar'}
                {p.streak > 1 && ` · 🔥 ${p.streak}`}
              </span>
            </span>
            <span className="shrink-0 text-right text-[16px] font-extrabold tabular-nums text-ink">{fmt(p.points)}</span>
            {s.league.is_owner && !p.me && (
              <button onClick={() => kick(p)} aria-label={`Sacar a ${p.nickname}`} className="shrink-0 rounded-full p-1 text-muted/60 hover:text-rose-500">
                <UserMinus size={16} />
              </button>
            )}
          </li>
        ))}
      </ol>

      {s.players.length === 1 && <p className="mt-3 text-[13px] text-muted">Aún estás tú solo. Invita a tus amigos con el botón de arriba.</p>}
      {s.players.length > 1 && pending.length > 0 && (
        <p className="mt-3 text-[13px] text-muted">
          Faltan por jugar hoy: <b className="text-ink">{pending.map((p) => (p.me ? 'tú' : p.nickname)).join(', ')}</b>
        </p>
      )}
      <p className="mt-3 text-[12px] text-muted">
        Código de la liga: <b className="tracking-wider text-ink">{s.league.code}</b>
      </p>
      <button onClick={leave} className="mt-3 flex items-center gap-1.5 text-[13px] font-semibold text-muted hover:text-rose-500">
        <LogOut size={14} /> Salir de la liga
      </button>
    </Card>
  )
}

function CreateLeagueSheet({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const toast = useToast()
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🏆')
  const [busy, setBusy] = useState(false)
  return (
    <Modal open={open} onClose={onClose} title="Nueva liga">
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (name.trim().length < 2 || busy) return
          setBusy(true)
          try {
            const r = await createLeague(name, emoji)
            toast({ emoji, message: 'Liga creada. Ahora invita a tus amigos.' })
            setName('')
            onCreated(r.id)
          } catch (err) {
            toast({ emoji: '⚠️', message: errorText(err) })
          } finally {
            setBusy(false)
          }
        }}
      >
        <Label>Nombre</Label>
        <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={30} placeholder="Ej.: Los del insti" className={inputCls} />
        <div className="mt-4">
          <Label>Emoji</Label>
          <div className="grid grid-cols-6 gap-1.5">
            {LEAGUE_EMOJIS.map((x) => (
              <button
                type="button"
                key={x}
                onClick={() => setEmoji(x)}
                aria-label={`Emoji ${x}`}
                className={`grid aspect-square place-items-center rounded-xl text-xl transition ${emoji === x ? 'bg-lilac ring-2 ring-lavender' : 'hover:bg-cream'}`}
              >
                {x}
              </button>
            ))}
          </div>
        </div>
        <Button type="submit" className="mt-5 w-full" disabled={name.trim().length < 2 || busy}>
          Crear liga
        </Button>
      </form>
    </Modal>
  )
}

function JoinLeagueSheet({ open, onClose, onJoined }: { open: boolean; onClose: () => void; onJoined: (id: string) => void }) {
  const toast = useToast()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  return (
    <Modal open={open} onClose={onClose} title="Unirme a una liga">
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          if (code.trim().length < 6 || busy) return
          setBusy(true)
          setError('')
          try {
            const r = await joinLeague(code)
            toast({ emoji: '🏆', message: r.already ? 'Ya estabas en esta liga' : `Te has unido a ${r.name}` })
            setCode('')
            onJoined(r.id)
          } catch (err) {
            setError(errorText(err))
          } finally {
            setBusy(false)
          }
        }}
      >
        <Label>Código de la liga</Label>
        <input
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
          maxLength={6}
          placeholder="ABC123"
          className={`${inputCls} text-center text-[22px] font-extrabold tracking-[0.3em]`}
        />
        {error && <p className="mt-2 text-[13px] font-semibold text-rose-500">{error}</p>}
        <Button type="submit" className="mt-4 w-full" disabled={code.trim().length < 6 || busy}>
          Unirme
        </Button>
      </form>
    </Modal>
  )
}
