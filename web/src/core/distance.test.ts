import { describe, it, expect } from 'vitest'
import { haversine, formatDistance, isInPrague, PRAGUE_BOX } from './distance'

describe('haversine', () => {
  it('returns near-zero for same point', () => {
    expect(haversine(50.088, 14.42, 50.088, 14.42)).toBeCloseTo(0, 3)
  })

  it('gives ~1.4 km between Cross Club and Fuchs2 (approximate)', () => {
    // Cross Club: 50.1083, 14.4432
    // Fuchs2 Štvanice area: ~50.1000, 14.4600
    const d = haversine(50.1083, 14.4432, 50.100, 14.460)
    expect(d).toBeGreaterThan(0.5)
    expect(d).toBeLessThan(3)
  })

  it('1 km is roughly 0.009 lat degrees', () => {
    const d = haversine(50.0, 14.4, 50.009, 14.4)
    expect(d).toBeCloseTo(1.0, 0)
  })
})

describe('formatDistance', () => {
  it('shows meters for < 1 km', () => {
    expect(formatDistance(0.3, 'sk')).toBe('300 m')
    expect(formatDistance(0.75, 'en')).toBe('750 m')
  })

  it('shows km with comma for SK/CS', () => {
    expect(formatDistance(1.2, 'sk')).toBe('1,2 km')
    expect(formatDistance(2.5, 'cs')).toBe('2,5 km')
  })

  it('shows km with dot for EN', () => {
    expect(formatDistance(1.2, 'en')).toBe('1.2 km')
  })
})

describe('isInPrague (task 116)', () => {
  it('inside: centre, Letňany; exactly on the edge', () => {
    expect(isInPrague({ lat: 50.088, lng: 14.4208 })).toBe(true)
    expect(isInPrague({ lat: 50.1326, lng: 14.5143 })).toBe(true)
    expect(isInPrague({ lat: PRAGUE_BOX.south, lng: PRAGUE_BOX.west })).toBe(true)
  })
  it('outside: Brno, Kladno (west), Kralupy (north), Bratislava', () => {
    expect(isInPrague({ lat: 49.1951, lng: 16.6068 })).toBe(false)
    expect(isInPrague({ lat: 50.1473, lng: 14.1028 })).toBe(false)
    expect(isInPrague({ lat: 50.2411, lng: 14.3115 })).toBe(false)
    expect(isInPrague({ lat: 48.1486, lng: 17.1077 })).toBe(false)
  })
})
