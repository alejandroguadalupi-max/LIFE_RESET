import { useEffect, useSyncExternalStore } from 'react'
import { friendsToday, type FriendsToday } from '../../lib/social'
import { useCloud } from '../../state/CloudContext'

/** Lo que ha hecho hoy la gente de tus ligas. Compartido entre Hoy y el punto de aviso de la pestaña Liga. */
let state: FriendsToday | null = null
let loadedFor: string | null = null
let loading: Promise<void> | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function refreshFriendsToday() {
  loading = friendsToday()
    .then((s) => {
      // Rellena lo que falte si el servidor aún tiene la versión anterior de social.sql.
      state = {
        leagues: Number(s.leagues) || 0,
        me: { played: !!s.me?.played, posted: !!s.me?.posted, mission: !!s.me?.mission, points: s.me?.points ?? 0, avatar: s.me?.avatar ?? null },
        reactions: s.reactions ?? [],
        friends: (s.friends ?? []).map((f) => ({ ...f, avatar: f.avatar ?? null, mission: !!f.mission, points: f.points ?? 0 })),
      }
    })
    .catch(() => {
      state = null
    })
    .finally(() => {
      loading = null
      emit()
    })
  return loading
}

export function useFriendsToday(): FriendsToday | null {
  const cloud = useCloud()
  const uid = cloud.user?.id ?? null
  const snap = useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => state,
  )
  useEffect(() => {
    if (!uid) {
      state = null
      loadedFor = null
      emit()
      return
    }
    if (loadedFor !== uid && !loading) {
      loadedFor = uid
      refreshFriendsToday()
    }
    // Al volver a la app, por si tus amigos han jugado o subido su foto.
    const onVis = () => document.visibilityState === 'visible' && !loading && refreshFriendsToday()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [uid])
  return uid ? snap : null
}
