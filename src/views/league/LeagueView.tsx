import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, LogOut, Pencil, Plus, Send, UserMinus, Users } from 'lucide-react'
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
import { Avatar, squareJpeg } from './Avatar'
import { DayPointsCard } from './DayPoints'
import { DayPhotosCard } from './DayPhotos'
import { refreshFriendsToday, useFriendsToday } from './friendsToday'
import { useProfile } from './useProfile'
import { WrappedBanner } from './Wrapped'

export const INVITE_KEY = 'life-reset:invite'
const LEAGUE_EMOJIS = ['🏆', '🔥', '⚡', '🦁', '🚀', '🧠', '💪', '🎯', '👑', '🐺', '🌟', '🍕']
const fmt = (n: number) => n.toLocaleString('es-ES')

export function LeagueView({ onAuth, goHabits, goDiary }: { onAuth: (m: AuthMode) => void; goHabits: () => void; goDiary: () => void }) {
  const cloud = useCloud()
  const profile = useProfile()

  if (!cloud.enabled || !cloud.user) {
    return (
      <>
        <PageTitle title="Liga" />
        <div className="mx-auto max-w-xl space-y-4">
          <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#1e1b4b] via-[#3b2a8a] to-[#7c3aed] p-6 text-white">
            <div className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-[#f43f8e]/40 blur-3xl" />
            <h2 className="relative text-[28px] font-extrabold leading-[1.1]">Compite con tus amigos a ver quién vive mejor</h2>
            <ul className="relative mt-4 space-y-2.5 text-[15px] leading-snug text-white/90">
              <li className="flex gap-3"><span className="text-[22px] leading-none">🎯</span><span><b className="text-white">Misión del día:</b> algo pequeño en la vida real, la misma para todos.</span></li>
              <li className="flex gap-3"><span className="text-[22px] leading-none">🌿</span><span><b className="text-white">Suma puntos viviendo:</b> tus hábitos, tu diario y menos tiempo en redes.</span></li>
              <li className="flex gap-3"><span className="text-[22px] leading-none">📸</span><span><b className="text-white">Foto del día:</b> solo ves las de tus amigos si subes la tuya.</span></li>
              <li className="flex gap-3"><span className="text-[22px] leading-none">🏆</span><span><b className="text-white">Gana el año:</b> la liga acaba el 31 de diciembre, con tu resumen del año.</span></li>
            </ul>
            <LeaguePreview />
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

  return <LeagueHome goHabits={goHabits} goDiary={goDiary} profile={profile} />
}

/** Así se ve una liga (de ejemplo), para quien aún no tiene cuenta. */
function LeaguePreview() {
  const rows = [
    { n: 'Marta', p: '1.248', s: '🔥 23', m: '🥇' },
    { n: 'Tú', p: '1.190', s: '🔥 9', m: '🥈', me: true },
    { n: 'Leo', p: '973', s: '🔥 4', m: '🥉' },
  ]
  return (
    <div className="relative mt-5 rounded-2xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur" aria-hidden>
      {rows.map((r) => (
        <div key={r.n} className={`flex items-center gap-3 rounded-xl px-2.5 py-2 ${r.me ? 'bg-white/15' : ''}`}>
          <span className="w-6 text-center text-[16px]">{r.m}</span>
          <span className="flex-1 text-[15px] font-bold">{r.n}</span>
          <span className="text-[12px] text-white/70">{r.s}</span>
          <span className="w-16 text-right text-[15px] font-extrabold tabular-nums">{r.p}</span>
        </div>
      ))}
      <div className="mt-2 flex gap-2">
        {[
          ['from-[#ff9a6b] to-[#f43f8e]', 'Marta', '🏃'],
          ['from-[#5eead4] to-[#3b82f6]', 'Leo', '🔒'],
          ['from-[#fde047] to-[#fb7185]', 'Tú', '📸'],
        ].map(([g, n, e]) => (
          <div key={n} className={`relative h-24 flex-1 overflow-hidden rounded-xl bg-gradient-to-br ${g}`}>
            <span className="absolute inset-0 grid place-items-center text-[28px]">{e}</span>
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/50 to-transparent px-2 pb-1 pt-4 text-[12px] font-bold">{n}</span>
          </div>
        ))}
      </div>
    </div>
  )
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
        <p className="mt-1 text-[14px] text-muted">Es el nombre que saldrá en la clasificación. Luego podrás ponerte una foto.</p>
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

type Profile = ReturnType<typeof useProfile>

function LeagueHome({ goHabits, goDiary, profile }: { goHabits: () => void; goDiary: () => void; profile: Profile }) {
  const [editing, setEditing] = useState(false)
  const [photosKey, setPhotosKey] = useState(0)
  const toast = useToast()
  const [leagues, setLeagues] = useState<LeagueSummary[] | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [standings, setStandings] = useState<Standings | null>(null)
  const [sheet, setSheet] = useState<'create' | 'join' | null>(null)
  const [invite, setInvite] = useState<string | null>(() => sessionStorage.getItem(INVITE_KEY))
  const [error, setError] = useState('')
  const nickname = profile.nickname ?? ''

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
  // Tus puntos se mandan solos al cambiar algo: la clasificación se actualiza poco después.
  const ft = useFriendsToday()
  useEffect(() => {
    if (ft) loadStandings()
  }, [ft]) // eslint-disable-line react-hooks/exhaustive-deps

  const joined = (id: string) => {
    sessionStorage.removeItem(INVITE_KEY)
    setInvite(null)
    setSheet(null)
    loadLeagues(id)
    refreshFriendsToday()
  }

  return (
    <>
      <PageTitle title="Liga" />
      {leagues && leagues.length > 1 && (
        <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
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
      <div className="mx-auto grid max-w-5xl gap-4 lg:grid-cols-2 lg:items-start">
        <div className="space-y-4">
          <WrappedBanner />
          {invite && <InviteCard code={invite} onJoined={joined} onDismiss={() => (sessionStorage.removeItem(INVITE_KEY), setInvite(null))} />}
          {selected && <DayPhotosCard leagueId={selected} refreshKey={photosKey} onPosted={refreshFriendsToday} myName={nickname || 'Tú'} myAvatar={profile.avatar} />}
          {leagues && leagues.length > 0 && <DayPointsCard goHabits={goHabits} goDiary={goDiary} />}
        </div>
        <div className="space-y-4">
          {error && error !== 'Esto estará disponible muy pronto.' && <p className="rounded-2xl bg-rose-50 px-4 py-3 text-[13px] font-semibold text-rose-600">{error}</p>}
          {leagues === null ? (
            <div className="h-48 animate-pulse rounded-[28px] bg-surface" />
          ) : leagues.length === 0 ? (
            <Card>
              <p className="text-[36px] leading-none">👥</p>
              <h2 className="mt-3 text-[20px] font-extrabold text-ink">Crea tu liga</h2>
              <p className="mt-1 text-[14px] leading-relaxed text-muted">
                Invita a tus amigos con un enlace. Cada día sumáis puntos haciendo vuestros hábitos, la misión del día y usando menos las redes. Gana quien más tenga el 31 de diciembre.
              </p>
            </Card>
          ) : (
            standings && <StandingsCard s={standings} onChanged={() => loadLeagues()} onRefresh={loadStandings} />
          )}
          {nickname && (
            <button onClick={() => setEditing(true)} className="flex w-full items-center gap-3 rounded-[22px] bg-surface p-3 text-left ring-1 ring-black/[0.05] transition hover:ring-lavender/40">
              <Avatar name={nickname} path={profile.avatar} size={44} />
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] text-muted">Juegas como</span>
                <span className="block truncate text-[15px] font-bold text-ink">{nickname}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-lilac px-3 py-1.5 text-[12px] font-bold text-lavender-dark">
                <Pencil size={12} /> {profile.avatar ? 'Editar' : 'Poner foto'}
              </span>
            </button>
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
      <ProfileSheet
        open={editing}
        profile={profile}
        onClose={() => setEditing(false)}
        onSaved={() => {
          loadStandings()
          setPhotosKey((k) => k + 1)
        }}
      />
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
    const r = await shareText(`Únete a mi liga «${s.league.name}» en LIFE RESET: cada día sumamos puntos con nuestros hábitos, una misión en la vida real y menos redes. A ver quién gana el año.\n${inviteLink(s.league.code)}`)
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
            <span className="w-6 shrink-0 text-center text-[16px] font-extrabold tabular-nums text-ink">{medal(ranks[i])}</span>
            <Avatar name={p.nickname} path={p.avatar} size={38} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[15px] font-bold text-ink">
                {p.nickname}
                {p.me && <span className="font-semibold text-muted"> (tú)</span>}
              </span>
              <span className="block text-[12px] text-muted">
                {p.played_today ? `Hoy +${fmt(p.today_points ?? 0)}` : 'Hoy, nada aún'}
                {p.mission_today && ' · 🎯'}
                {p.posted_today && ' · 📸'}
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
          Aún sin sumar hoy: <b className="text-ink">{pending.map((p) => (p.me ? 'tú' : p.nickname)).join(', ')}</b>
        </p>
      )}
      <p className="mt-2 text-[12px] text-muted">🎯 misión cumplida · 📸 foto subida · 🔥 días seguidos con 50+ puntos</p>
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

function ProfileSheet({ open, profile, onClose, onSaved }: { open: boolean; profile: Profile; onClose: () => void; onSaved: () => void }) {
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [nick, setNick] = useState(profile.nickname ?? '')
  const [busy, setBusy] = useState<'name' | 'photo' | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    if (open) {
      setNick(profile.nickname ?? '')
      setError('')
    }
  }, [open, profile.nickname])

  const photo = async (file: File | null) => {
    setBusy('photo')
    try {
      await profile.savePhoto(file ? await squareJpeg(file) : null)
      toast({ emoji: '📸', message: file ? 'Foto de perfil puesta' : 'Foto de perfil quitada' })
      onSaved()
    } catch (e) {
      toast({ emoji: '⚠️', message: e instanceof Error && e.message === 'jpeg' ? 'No se ha podido usar esa foto.' : errorText(e) })
    } finally {
      setBusy(null)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Tu perfil en la liga">
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) photo(f)
          e.target.value = ''
        }}
      />
      <div className="flex flex-col items-center">
        <button onClick={() => input.current?.click()} disabled={!!busy} className="relative" aria-label="Cambiar foto de perfil">
          <Avatar name={profile.nickname ?? '?'} path={profile.avatar} size={112} className={busy === 'photo' ? 'animate-pulse' : ''} />
          <span className="absolute bottom-0 right-0 grid h-9 w-9 place-items-center rounded-full bg-ink text-cream ring-4 ring-surface">
            <Camera size={16} />
          </span>
        </button>
        <div className="mt-3 flex gap-2">
          <button onClick={() => input.current?.click()} disabled={!!busy} className="rounded-full bg-lilac px-3.5 py-1.5 text-[13px] font-bold text-lavender-dark">
            {profile.avatar ? 'Cambiar foto' : 'Poner foto'}
          </button>
          {profile.avatar && (
            <button onClick={() => photo(null)} disabled={!!busy} className="rounded-full bg-cream px-3.5 py-1.5 text-[13px] font-bold text-muted">
              Quitar
            </button>
          )}
        </div>
        <p className="mt-2 text-center text-[12px] text-muted">Solo la ve la gente de tus ligas.</p>
      </div>
      <form
        className="mt-5"
        onSubmit={async (e) => {
          e.preventDefault()
          if (nick.trim().length < 2 || busy) return
          setBusy('name')
          setError('')
          try {
            await profile.save(nick)
            onSaved()
            onClose()
          } catch (err) {
            setError(errorText(err))
          } finally {
            setBusy(null)
          }
        }}
      >
        <Label>Tu nombre</Label>
        <input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} placeholder="Tu nombre o apodo" className={inputCls} />
        {error && <p className="mt-2 text-[13px] font-semibold text-rose-500">{error}</p>}
        <p className="mt-2 text-[12px] text-muted">En cada liga, cada nombre solo puede usarlo una persona.</p>
        <Button type="submit" className="mt-4 w-full" disabled={nick.trim().length < 2 || !!busy || nick.trim() === profile.nickname}>
          Guardar nombre
        </Button>
      </form>
    </Modal>
  )
}
