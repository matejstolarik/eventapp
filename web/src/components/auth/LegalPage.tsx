import { createPortal } from 'react-dom'
import type { Language } from '../../core/types'
import { getDict } from '../../i18n'
import { useBackTrap } from '../../core/backTrap'
import { parseMarkdown, type Inline } from '../../core/markdown'
import { FONT, HEAD, topPad, Z_LAYER } from './parts'
import termsSk from '../../../../docs/legal/terms.sk.md?raw'
import termsCs from '../../../../docs/legal/terms.cs.md?raw'
import termsEn from '../../../../docs/legal/terms.en.md?raw'
import privacySk from '../../../../docs/legal/privacy.sk.md?raw'
import privacyCs from '../../../../docs/legal/privacy.cs.md?raw'
import privacyEn from '../../../../docs/legal/privacy.en.md?raw'

export type LegalDoc = 'terms' | 'privacy'
const TEXT: Record<LegalDoc, Record<Language, string>> = {
  terms: { sk: termsSk, cs: termsCs, en: termsEn },
  privacy: { sk: privacySk, cs: privacyCs, en: privacyEn },
}

const inline = (parts: Inline[]) => parts.map((p, i) => p.bold
  ? <b key={i} style={{ fontWeight: 700, color: '#F4F2FF' }}>{p.text}</b> : <span key={i}>{p.text}</span>)

/** Terms / Privacy Policy from docs/legal (task 105), over whatever opened it. */
export function LegalPage({ doc, lang, onClose }: { doc: LegalDoc; lang: Language; onClose: () => void }) {
  const release = useBackTrap(() => { onClose(); return false })
  const text: React.CSSProperties = { margin: '0 0 12px', fontSize: 15, lineHeight: '22px', color: '#B9B6CC', overflowWrap: 'anywhere' }
  return createPortal(
    <div data-testid={`legal-${doc}`} style={{
      position: 'fixed', inset: 0, zIndex: Z_LAYER + 10, background: '#111118', color: '#F4F2FF', fontFamily: FONT,
      overflowY: 'auto', overscrollBehavior: 'contain', boxSizing: 'border-box',
      padding: `${topPad(12)} 16px calc(40px + env(safe-area-inset-bottom))`,
    }}>
      <button type="button" data-testid="legal-back" aria-label={getDict(lang).auth.back} onClick={() => void release().then(onClose)} style={{
        width: 44, height: 44, marginLeft: -10, padding: 0, border: 0, background: 'none', color: '#F4F2FF', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
      </button>
      {parseMarkdown(TEXT[doc][lang]).map((b, i) => {
        if (b.type === 'h1') return <h1 key={i} style={{ margin: '4px 0 8px', fontFamily: HEAD, fontSize: 32, fontWeight: 700, lineHeight: 1.15 }}>{inline(b.parts)}</h1>
        if (b.type === 'h2') return <h2 key={i} style={{ margin: '28px 0 8px', fontFamily: HEAD, fontSize: 22, fontWeight: 700, lineHeight: 1.2 }}>{inline(b.parts)}</h2>
        if (b.type === 'ul') return (
          <ul key={i} style={{ ...text, paddingLeft: 20 }}>{b.items.map((it, j) => <li key={j} style={{ marginBottom: 6 }}>{inline(it)}</li>)}</ul>
        )
        return <p key={i} style={text}>{inline(b.parts)}</p>
      })}
    </div>,
    document.body,
  )
}
