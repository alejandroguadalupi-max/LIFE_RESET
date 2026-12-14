import { describe, expect, it } from 'vitest'
import { createInitialData, normalize, reducer } from './logic'
import { dayBase, MISSIONS, missionFor } from './missions'

describe('misión del día', () => {
  it('es la misma todo el día y cambia de un día a otro', () => {
    expect(missionFor('2026-12-14').id).toBe(missionFor('2026-12-14').id)
    expect(missionFor('2026-12-14').id).not.toBe(missionFor('2026-12-15').id)
  })

  it('no se repite hasta pasar por todas', () => {
    const seen = new Set<string>()
    const start = new Date('2027-03-01T12:00:00')
    for (let i = 0; i < MISSIONS.length; i++) {
      const d = new Date(start.getTime() + i * 86400000)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      seen.add(missionFor(key).id)
    }
    expect(seen.size).toBe(MISSIONS.length)
    expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(MISSIONS.length)
  })

  it('marcarla y desmarcarla se guarda y sobrevive a normalize', () => {
    const today = '2026-12-14'
    let d = createInitialData(today)
    d = reducer(d, { type: 'TOGGLE_MISSION', id: missionFor(today).id, today })
    expect(d.missions[today]).toBe(missionFor(today).id)
    expect(normalize(JSON.parse(JSON.stringify(d)))!.missions[today]).toBe(missionFor(today).id)
    d = reducer(d, { type: 'TOGGLE_MISSION', id: missionFor(today).id, today })
    expect(d.missions[today]).toBeUndefined()
  })

  it('el código del diario sobrevive a normalize y se puede quitar', () => {
    let d = createInitialData('2026-12-14')
    d = reducer(d, { type: 'SET_DIARY_LOCK', lock: { salt: 'ab', hash: 'cd' } })
    expect(normalize(JSON.parse(JSON.stringify(d)))!.settings.diaryLock).toEqual({ salt: 'ab', hash: 'cd' })
    d = reducer(d, { type: 'SET_DIARY_LOCK', lock: null })
    expect(normalize(JSON.parse(JSON.stringify(d)))!.settings.diaryLock).toBeNull()
  })
})

describe('puntos del día (igual que el servidor)', () => {
  it('coinciden con los casos de supabase/social.sql', () => {
    expect(dayBase({ habitsDone: 3, habitsDue: 4, social: 25, diary: true, mission: true })).toBe(90)
    expect(dayBase({ habitsDone: 1, habitsDue: 1, social: null, diary: false, mission: false })).toBe(13)
    expect(dayBase({ habitsDone: 5, habitsDue: 5, social: 0, diary: false, mission: false })).toBe(60)
    expect(dayBase({ habitsDone: 4, habitsDue: 4, social: 200, diary: false, mission: true })).toBe(70)
    expect(dayBase({ habitsDone: 0, habitsDue: 0, social: 60, diary: true, mission: true })).toBe(55)
  })
})
