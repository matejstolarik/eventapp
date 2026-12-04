import { describe, it, expect } from 'vitest'
import { computeAppGap, fixedBottom, safeTop } from './viewport'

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
