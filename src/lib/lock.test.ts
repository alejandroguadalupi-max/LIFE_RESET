import { describe, expect, it } from 'vitest'
import { checkCode, hashCode, makeLock, sha256 } from './lock'

const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
const sha = (t: string) => hex(sha256(new TextEncoder().encode(t)))

describe('código del diario', () => {
  it('sha256 da los valores de referencia oficiales', () => {
    expect(sha('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
    expect(sha('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
    expect(sha('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe('248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1')
    expect(sha('abcdefghbcdefghicdefghijdefghijkefghijklfghijklmghijklmnhijklmnoijklmnopjklmnopqklmnopqrlmnopqrsmnopqrstnopqrstu')).toBe(
      'cf5b16a778af8380036ce59e7b0492370b249b11e8f07a51afac45037afee9d1',
    )
  })

  it('el código correcto abre y los demás no', () => {
    const t = Date.now()
    const lock = makeLock('1234')
    expect(Date.now() - t).toBeLessThan(1500)
    expect(lock.hash).not.toContain('1234')
    expect(checkCode(lock, '1234')).toBe(true)
    expect(checkCode(lock, '1235')).toBe(false)
    expect(checkCode(lock, '')).toBe(false)
  })

  it('la misma clave con otra sal da otra huella', () => {
    expect(hashCode('1234', 'a')).not.toBe(hashCode('1234', 'b'))
  })
})
