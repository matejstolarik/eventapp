import { describe, it, expect } from 'vitest'

const files = import.meta.glob<string>(['./*.ts', '!./*.test.ts'], { query: '?raw', import: 'default', eager: true })

describe('For-you icon in texts (task 110)', () => {
  it('no translation contains the character U+2726, only the {sparkle} token', () => {
    expect(Object.keys(files)).toEqual(expect.arrayContaining(['./sk.ts', './cs.ts', './en.ts']))
    for (const [name, source] of Object.entries(files)) expect(source.includes('\u2726'), name).toBe(false)
  })
})
