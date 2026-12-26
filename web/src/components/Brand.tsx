// Task 095: Fuzzer brand mark in the app. Shapes copied from
// docs/design/brand/fuzzer/fuzzer-icon.svg and fuzzer-logo-lockup-white.svg;
// only the colours change (grey signature in Settings).
import type { Language } from '../core/types'
import { getDict } from '../i18n'
import { onSignatureTap } from '../core/viewport'

const MARK_PATH = 'M-6.05 33.55 L32.71 33.55 L-6.05 60.60 L55.42 60.60 L74.05 47.60 L35.29 47.60 L74.05 20.55 L35.29 20.55 L74.05 -6.50 L12.58 -6.50 L-6.05 6.50 L32.71 6.50 Z'

const WORDMARK_PATH = 'M20 -460H183V-510Q183 -570 205.5 -610.0Q228 -650 280.5 -670.0Q333 -690 423 -690H654V-530H523Q483 -531 461.5 -526.0Q440 -521 431.5 -506.0Q423 -491 423 -460H654V-310H423V0H183V-310H20Z M1585 0H1345V-170Q1342 -163 1338 -156Q1321 -128 1292.0 -98.0Q1263 -68 1221.0 -42.5Q1179 -17 1125.0 -1.0Q1071 15 1005.0 15.0Q939 15 880.0 1.5Q821 -12 775.0 -43.0Q729 -74 703.0 -126.5Q677 -179 677 -258V-490H917V-283Q917 -228 935.5 -198.0Q954 -168 994.0 -156.5Q1034 -145 1097 -145Q1156 -145 1206.5 -162.5Q1257 -180 1296 -205Q1326 -225 1345 -243V-490H1585Z M2418 -340 1977 -150H2424V0H1648V-150L2086 -340H1648V-490H2418Z M3272 -340 2831 -150H3278V0H2502V-150L2940 -340H2502V-490H3272Z M4017 -176H4253Q4244 -118 4195.5 -75.0Q4147 -32 4054.5 -8.5Q3962 15 3819 15Q3668 15 3558.5 -9.0Q3449 -33 3390.0 -90.0Q3331 -147 3331 -244Q3331 -340 3388.5 -397.5Q3446 -455 3555.0 -480.0Q3664 -505 3819 -505Q3971 -505 4068.0 -478.0Q4165 -451 4211.0 -390.5Q4257 -330 4255 -227H3575Q3580 -201 3603.5 -179.0Q3627 -157 3676.5 -143.5Q3726 -130 3809 -130Q3895 -130 3950.5 -142.0Q4006 -154 4017 -176ZM3809 -360Q3703 -360 3647.5 -337.0Q3592 -314 3582 -291H4022Q4015 -317 3966.0 -338.5Q3917 -360 3809 -360Z M4293 -490H4533V-320Q4535 -325 4537 -330Q4550 -358 4572.0 -388.5Q4594 -419 4626.0 -445.5Q4658 -472 4699.5 -488.5Q4741 -505 4791 -505V-305Q4726 -305 4672.0 -293.0Q4618 -281 4580 -265Q4551 -252 4533 -240V0H4293Z'

const GREY = '#8E8AA6'
const APP_BG = '#111118'

/** Rounded app icon (fuzzer-icon.svg): pink square, dark mark. */
export function FuzzerIcon({ size, bg = '#FF4D8D', fg = '#0B0A0F' }: { size: number; bg?: string; fg?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <rect width="512" height="512" rx="112" fill={bg} />
      <path d={MARK_PATH} fill={fg} transform="translate(256 256) scale(4.0909) translate(-34.0 -27.05)" />
    </svg>
  )
}

/** The mark alone (fuzzer-mark-black.svg), 100 x 80. */
export function FuzzerMark({ height, color = '#0B0A0F' }: { height: number; color?: string }) {
  return (
    <svg width={height * 1.25} height={height} viewBox="0 0 100 80" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <path d={MARK_PATH} fill={color} transform="translate(50 40) scale(1.1985) translate(-34.0 -27.05)" />
    </svg>
  )
}

/** "fuzzer" wordmark (curves from the lockup), cropped to the glyph bounds. */
function FuzzerWordmark({ height, color }: { height: number; color: string }) {
  // Glyph bounds in font units: x 20..4791, y -690..15
  const w = 4771, h = 705
  return (
    <svg height={height} width={(height * w) / h} viewBox={`20 -690 ${w} ${h}`} aria-hidden="true" style={{ display: 'block' }}>
      <path d={WORDMARK_PATH} fill={color} />
    </svg>
  )
}

/** Build date (Prague) formatted per language: "13. 12. 2026" / "Dec 13, 2026". */
export function formatBuildDate(iso: string, lang: Language): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (lang === 'en') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    return `${months[m - 1]} ${d}, ${y}`
  }
  return `${d}. ${m}. ${y}`
}

/** Task 095 (design C2): small grey signature at the end of Settings (107, before in My account). */
export function FuzzerSignature({ lang }: { lang: Language }) {
  const dict = getDict(lang)
  return (
    // Task 102: 5 quick taps toggle the hidden viewport diagnostics.
    <div data-testid="account-signature" onClick={() => onSignatureTap()} style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: '32px 0 8px',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }} aria-label="fuzzer" role="img">
        <FuzzerIcon size={16} bg={GREY} fg={APP_BG} />
        <FuzzerWordmark height={12} color={GREY} />
      </div>
      <span style={{ fontSize: 11, color: GREY }}>{dict.account.version} {formatBuildDate(__BUILD_DATE__, lang)}</span>
    </div>
  )
}
