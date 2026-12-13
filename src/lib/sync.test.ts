import { describe, expect, it } from 'vitest'
import { decideSync, type SyncMeta } from './sync'
import { localUsed } from '../state/CloudContext'
import { createInitialData } from './logic'

const meta = (m: Partial<SyncMeta> = {}): SyncMeta => ({ rev: null, dirty: false, ...m })

describe('sincronización', () => {
  it('cuenta nueva sin datos en la nube → sube lo local', () => {
    expect(decideSync({ meta: meta(), userId: 'u1', localUsed: true, remoteRev: null })).toBe('push')
  })
  it('mismo usuario y misma versión → nada, o subir si hay cambios pendientes', () => {
    expect(decideSync({ meta: meta({ userId: 'u1', rev: 4 }), userId: 'u1', localUsed: true, remoteRev: 4 })).toBe('noop')
    expect(decideSync({ meta: meta({ userId: 'u1', rev: 4, dirty: true }), userId: 'u1', localUsed: true, remoteRev: 4 })).toBe('push')
  })
  it('otro dispositivo guardó después → traer; si además hay cambios locales → conflicto', () => {
    expect(decideSync({ meta: meta({ userId: 'u1', rev: 4 }), userId: 'u1', localUsed: true, remoteRev: 6 })).toBe('pull')
    expect(decideSync({ meta: meta({ userId: 'u1', rev: 4, dirty: true }), userId: 'u1', localUsed: true, remoteRev: 6 })).toBe('conflict')
  })
  it('dispositivo nuevo: si no se ha usado, trae la nube; si se ha usado, pregunta', () => {
    expect(decideSync({ meta: meta(), userId: 'u1', localUsed: false, remoteRev: 3 })).toBe('pull')
    expect(decideSync({ meta: meta(), userId: 'u1', localUsed: true, remoteRev: 3 })).toBe('conflict')
  })
  it('nunca mezcla datos de otra cuenta', () => {
    expect(decideSync({ meta: meta({ userId: 'u2', rev: 9, dirty: true }), userId: 'u1', localUsed: true, remoteRev: 3 })).toBe('pull')
  })
  it('los datos de ejemplo recién creados no cuentan como "usado"', () => {
    const d = createInitialData('2026-12-13')
    expect(localUsed(d)).toBe(false)
    expect(localUsed({ ...d, onboarded: true })).toBe(false)
    expect(localUsed({ ...d, onboarded: true, activity: { '2026-12-13': 1 } })).toBe(true)
  })
})
