import { describe, it, expect } from 'vitest'
import { formatBuildDate } from './Brand'

describe('formatBuildDate (task 095)', () => {
  it('uses D. M. YYYY for sk/cs and Mon D, YYYY for en', () => {
    expect(formatBuildDate('2026-12-04', 'sk')).toBe('4. 12. 2026')
    expect(formatBuildDate('2026-12-04', 'cs')).toBe('4. 12. 2026')
    expect(formatBuildDate('2026-12-04', 'en')).toBe('Dec 4, 2026')
  })
})
