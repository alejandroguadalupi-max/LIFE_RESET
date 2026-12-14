import { useCallback, useEffect, useState } from 'react'
import { getProfile, removeAvatar, setNickname, uploadAvatar } from '../../lib/social'
import { useCloud } from '../../state/CloudContext'
import { refreshFriendsToday } from './friendsToday'

/** El apodo y la foto con los que te ven en las ligas y en tus historias. */
export function useProfile(enabled = true) {
  const cloud = useCloud()
  const [state, setState] = useState<{ loaded: boolean; nickname: string | null; avatar: string | null; error: boolean }>({
    loaded: false,
    nickname: null,
    avatar: null,
    error: false,
  })

  const reload = useCallback(() => {
    if (!cloud.user) {
      setState({ loaded: true, nickname: null, avatar: null, error: false })
      return
    }
    getProfile()
      .then((p) => setState({ loaded: true, nickname: p?.nickname ?? null, avatar: p?.avatar ?? null, error: false }))
      .catch(() => setState({ loaded: true, nickname: null, avatar: null, error: true }))
  }, [cloud.user])

  useEffect(() => {
    if (enabled) reload()
  }, [enabled, reload])

  const save = useCallback(async (nick: string) => {
    const p = await setNickname(nick)
    setState((s) => ({ ...s, loaded: true, nickname: p.nickname, error: false }))
    return p.nickname
  }, [])

  const savePhoto = useCallback(
    async (blob: Blob | null) => {
      if (!cloud.user) return
      if (blob) {
        const path = await uploadAvatar(cloud.user.id, blob)
        setState((s) => ({ ...s, avatar: path }))
      } else {
        await removeAvatar()
        setState((s) => ({ ...s, avatar: null }))
      }
      refreshFriendsToday()
    },
    [cloud.user],
  )

  return { ...state, save, savePhoto, reload }
}
