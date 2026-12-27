import { SparkleIcon } from './EventRow'

const TOKEN = '{sparkle}'
const PUNCT = /^[.,!?:;]+/

/** App text with the Pre teba icon in place of `{sparkle}` (task 110, design 7d.16).
 * The word before the icon and punctuation right after it stay on the same line with it. On pink use color #0B0A0F. */
export function SparkleText({ text, color = '#FF4D8D' }: { text: string; color?: string }) {
  const parts = text.split(TOKEN)
  return (
    <>
      {parts.map((part, i) => {
        // punctuation at the start was already drawn with the icon before it
        const rest = i > 0 ? part.replace(PUNCT, '') : part
        if (i === parts.length - 1) return rest
        const after = parts[i + 1]!.match(PUNCT)?.[0]
        const before = rest.trimEnd()
        const cut = before.lastIndexOf(' ') + 1
        return (
          <span key={i}>
            {before.slice(0, cut)}
            <span style={{ whiteSpace: 'nowrap' }}>
              {before.slice(cut)}{before && '\u00a0'}
              {/* -0.15em: the middle of the icon at the middle of the capitals */}
              <span data-testid="text-sparkle" style={{ display: 'inline-block', height: '1em', lineHeight: 0, verticalAlign: '-0.15em' }}>
                <SparkleIcon size="1em" color={color} />
              </span>
              {after}
            </span>
          </span>
        )
      })}
    </>
  )
}
