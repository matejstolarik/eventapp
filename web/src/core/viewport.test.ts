import { describe, it, expect, vi } from 'vitest'
import { computeAppGap, fixedBottom, safeTop, createTapCounter, onSignatureTap, isViewportDebug, activeVariant, setVariant } from './viewport'

describe('computeAppGap (task 093)', () => {
  const scr = { w: 393, h: 852 }
  it('null outside iOS home-screen mode', () => {
    expect(computeAppGap(undefined, { w: 393, h: 793 }, scr)).toBeNull()
    expect(computeAppGap(false, { w: 393, h: 793 }, scr)).toBeNull()
  })
  it('gap = missing top safe area in standalone portrait', () => {
    expect(computeAppGap(true, { w: 393, h: 793 }, scr)).toBe(59)
  })
  it('null when the window already fills the display', () => {
    expect(computeAppGap(true, { w: 393, h: 852 }, scr)).toBeNull()
  })
  it('null for split view / not full width or too big a gap', () => {
    expect(computeAppGap(true, { w: 320, h: 793 }, scr)).toBeNull()
    expect(computeAppGap(true, { w: 393, h: 600 }, scr)).toBeNull()
  })
  it('landscape uses the short screen side', () => {
    expect(computeAppGap(true, { w: 852, h: 372 }, scr)).toBe(21)
  })
  it('css helpers', () => {
    expect(fixedBottom(28)).toBe('calc(28px - var(--app-gap, 0px))')
    expect(safeTop(52)).toBe('calc(52px + env(safe-area-inset-top, 0px))')
  })
})

describe('hidden viewport diagnostics (task 102)', () => {
  it('5 quick taps toggle, slow taps do not', () => {
    const tap = createTapCounter(5, 1500)
    const hits = [0, 200, 400, 600, 800].map(t => tap(t))
    expect(hits).toEqual([false, false, false, false, true])
    // next 5 taps toggle again
    expect([1000, 1200, 1400, 1600, 1800].map(t => tap(t))[4]).toBe(true)
    // a pause resets the count
    const slow = createTapCounter(5, 1500)
    expect([0, 2000, 4000, 6000, 8000].some(t => slow(t))).toBe(false)
  })
  it('signature taps turn the panel on and off; variant without diagnostics = A', () => {
    // Minimal browser stubs (the test environment is node).
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v) },
      removeItem: (k: string) => { store.delete(k) },
    })
    const classes = new Set<string>()
    vi.stubGlobal('document', { documentElement: {
      style: { setProperty() {}, removeProperty() {} },
      classList: {
        toggle: (c: string, on: boolean) => { if (on) classes.add(c); else classes.delete(c) },
        contains: (c: string) => classes.has(c),
      },
    } })
    vi.stubGlobal('window', { innerWidth: 393, innerHeight: 852, screen: { width: 393, height: 852 },
      dispatchEvent() { return true } })
    vi.stubGlobal('navigator', {})
    expect(isViewportDebug()).toBe(false)
    for (const t of [10_000, 10_100, 10_200, 10_300, 10_400]) onSignatureTap(t)
    expect(isViewportDebug()).toBe(true)
    setVariant('C')
    expect(activeVariant()).toBe('C')
    expect(document.documentElement.classList.contains('vp-c')).toBe(true)
    for (const t of [10_500, 10_600, 10_700, 10_800, 10_900]) onSignatureTap(t)
    expect(isViewportDebug()).toBe(false)
    expect(activeVariant()).toBe('A')
    expect(document.documentElement.classList.contains('vp-c')).toBe(false)
    vi.unstubAllGlobals()
  })
})
