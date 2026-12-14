import { useCallback, useEffect, useState } from 'react'
import { getProfile, setNickname } from '../../lib/social'
import { useCloud } from '../../state/CloudContext'

/** El apodo con el que te ven en las ligas y en tus historias. */
export function useProfile(enabled = true) {
  const cloud = useCloud()
  const [state, setState] = useState<{ loaded: boolean; nickname: string | null; error: boolean }>({ loaded: false, nickname: null, error: false })

  const reload = useCallback(() => {
    if (!cloud.user) {
      setState({ loaded: true, nickname: null, error: false })
      return
    }
    getProfile()
      .then((p) => setState({ loaded: true, nickname: p?.nickname ?? null, error: false }))
      .catch(() => setState({ loaded: true, nickname: null, error: true }))
  }, [cloud.user])

  useEffect(() => {
    if (enabled) reload()
  }, [enabled, reload])

  const save = useCallback(async (nick: string) => {
    const p = await setNickname(nick)
    setState({ loaded: true, nickname: p.nickname, error: false })
    return p.nickname
  }, [])

  return { ...state, save, reload }
}
