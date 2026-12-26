import { describe, expect, it } from 'vitest'
import { googleWidth, sha256Hex } from './googleButton'

describe('Google button (task 114)', () => {
  it('nonce hash is the hex form Supabase compares', async () => {
    expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })
  it('width fits after scaling and stays under the limit of Google', () => {
    expect(googleWidth(350)).toBe(304)
    expect(googleWidth(900)).toBe(400)
  })
})
