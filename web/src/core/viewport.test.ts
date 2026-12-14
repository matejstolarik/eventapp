import { describe, it, expect, vi, afterEach } from 'vitest'
import { fixedBottom, safeTop, createTapCounter, onSignatureTap, isViewportDebug, installViewportFix, STANDALONE_CLASS } from './viewport'

function stubDom(nav: object) {
  const classes = new Set<string>()
  const props = new Map<string, string>()
  vi.stubGlobal('document', { documentElement: {
    style: { setProperty: (k: string, v: string) => { props.set(k, v) }, removeProperty: (k: string) => { props.delete(k) } },
    classList: {
      toggle: (c: string, on: boolean) => { if (on) classes.add(c); else classes.delete(c) },
      contains: (c: string) => classes.has(c),
    },
  } })
  vi.stubGlobal('navigator', nav)
  return { classes, props }
}

afterEach(() => { vi.unstubAllGlobals() })

describe('iOS home-screen layout (task 103)', () => {
  it('standalone: class set, no --app-gap', () => {
    const { classes, props } = stubDom({ standalone: true })
    installViewportFix()
    expect(classes.has(STANDALONE_CLASS)).toBe(true)
    expect(props.has('--app-gap')).toBe(false)
  })
  it('not standalone (Safari, Android): nothing set', () => {
    for (const nav of [{}, { standalone: false }]) {
      const { classes, props } = stubDom(nav)
      installViewportFix()
      expect(classes.size).toBe(0)
      expect(props.size).toBe(0)
    }
  })
  it('css helpers', () => {
    expect(fixedBottom()).toBe('0px')
    expect(fixedBottom(28)).toBe('28px')
    expect(safeTop(52)).toBe('calc(52px + max(0px, env(safe-area-inset-top, 0px) - 40px))')
  })
})

describe('hidden viewport diagnostics (task 102)', () => {
  it('5 quick taps toggle, slow taps do not', () => {
    const tap = createTapCounter(5, 1500)
    const hits = [0, 200, 400, 600, 800].map(t => tap(t))
    expect(hits).toEqual([false, false, false, false, true])
    expect([1000, 1200, 1400, 1600, 1800].map(t => tap(t))[4]).toBe(true)
    const slow = createTapCounter(5, 1500)
    expect([0, 2000, 4000, 6000, 8000].some(t => slow(t))).toBe(false)
  })
  it('signature taps turn the panel on and off', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v) },
      removeItem: (k: string) => { store.delete(k) },
    })
    vi.stubGlobal('window', { dispatchEvent() { return true } })
    expect(isViewportDebug()).toBe(false)
    for (const t of [10_000, 10_100, 10_200, 10_300, 10_400]) onSignatureTap(t)
    expect(isViewportDebug()).toBe(true)
    for (const t of [10_500, 10_600, 10_700, 10_800, 10_900]) onSignatureTap(t)
    expect(isViewportDebug()).toBe(false)
  })
})
