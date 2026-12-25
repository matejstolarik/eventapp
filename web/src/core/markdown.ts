// Task 105: the little Markdown used by docs/legal – headings, paragraphs, lists, bold.
export interface Inline { text: string; bold: boolean }
export type Block = { type: 'h1' | 'h2' | 'p'; parts: Inline[] } | { type: 'ul'; items: Inline[][] }

export function parseInline(s: string): Inline[] {
  return s.split('**').map((text, i) => ({ text, bold: i % 2 === 1 })).filter(p => p.text)
}

export function parseMarkdown(md: string): Block[] {
  const out: Block[] = []
  for (const chunk of md.replace(/\r/g, '').split(/\n(?=#)|\n\s*\n/)) {
    let para: string[] = []
    let list: string[] | null = null
    const flush = () => {
      if (para.length) out.push({ type: 'p', parts: parseInline(para.join(' ')) })
      if (list) out.push({ type: 'ul', items: list.map(parseInline) })
      para = []; list = null
    }
    for (const raw of chunk.split('\n')) {
      const line = raw.trim()
      const h = /^(#+)\s+(.*)$/.exec(line)
      const li = /^[-*]\s+(.*)$/.exec(line)
      if (!line) continue
      if (h) { flush(); out.push({ type: h[1]!.length === 1 ? 'h1' : 'h2', parts: parseInline(h[2]!) }) }
      else if (li) { if (!list) { flush(); list = [] } list.push(li[1]!) }
      else if (list) (list as string[])[(list as string[]).length - 1] += ` ${line}`
      else para.push(line)
    }
    flush()
  }
  return out
}
