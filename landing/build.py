"""Task 115: build the landing page fuzzer.cz as static files (standard library only).

    python landing/build.py [output dir, default landing/dist]

Sources, nothing is copied by hand:
  docs/design/web/predloha.html   approved template (3 languages in one file) -> /, /sk/, /en/
  docs/legal/*.{cs,sk,en}.md      -> /podminky/, /soukromi/ and the same under /sk/, /en/
  docs/design/web/obrazky/og-*    link previews
  docs/design/brand/fuzzer/       icons

Every change of the template goes through swap(), which fails the build when the template
no longer contains the expected text, so nothing is dropped silently.
"""
import base64
import re
import shutil
import sys
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / 'docs/design/web'
LEGAL = ROOT / 'docs/legal'
BRAND = ROOT / 'docs/design/brand/fuzzer'
SITE = 'https://fuzzer.cz'

APP_STORE_BADGE = True  # popis.md part 7: set to False to remove the "App Store" badge

LANGS = {  # popis.md part 6; `back` = auth.back in web/src/i18n
    'cs': {'base': '/', 'locale': 'cs_CZ', 'back': 'Zpět', 'title': 'Fuzzer – kam dnes večer v Praze',
           'desc': 'Koncerty, párty, DJ a kultura v pražských klubech, barech a divadlech. Najdi, co ti sedne, a vyraz.'},
    'sk': {'base': '/sk/', 'locale': 'sk_SK', 'back': 'Späť', 'title': 'Fuzzer – kam dnes večer v Prahe',
           'desc': 'Koncerty, párty, DJ a kultúra v pražských kluboch, baroch a divadlách. Nájdi, čo ti sadne, a vyraz.'},
    'en': {'base': '/en/', 'locale': 'en_GB', 'back': 'Back', 'title': 'Fuzzer – where to tonight in Prague',
           'desc': 'Gigs, parties, DJs and culture in Prague’s clubs, bars and theatres. Find your kind of night and go.'},
}
DOCS = {'terms': 'podminky/', 'privacy': 'soukromi/'}
FONTS = ['outfit-latin-ext', 'outfit-latin', 'bricolage-latin-ext', 'bricolage-latin']  # order in the template

# Runs before the first paint so that the content does not flash (popis.md part 8).
EARLY = "matchMedia('(prefers-reduced-motion:reduce)').matches||document.documentElement.classList.add('m')"

EXTRA_CSS = """
/* added by landing/build.py: transition between the separate language pages */
@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}
/* added by landing/build.py: Terms and Privacy, text styles of the app's LegalPage.tsx */
.legal{max-width:720px;margin:auto}.back{display:flex;align-items:center;justify-content:center;width:44px;height:44px;margin-left:-10px;color:#F4F2FF}
.legal h1{margin:4px 0 8px;font-size:32px;line-height:1.15}.legal h2{margin:28px 0 8px;font-size:22px;line-height:1.2}
.legal p,.legal ul{margin:0 0 12px;font-size:15px;line-height:22px;color:#B9B6CC;overflow-wrap:anywhere}
.legal ul{padding-left:20px}.legal li{margin-bottom:6px}.legal b{font-weight:700;color:#F4F2FF}
"""


def swap(text: str, old: str, new: str, count: int = 1) -> str:
    found = text.count(old)
    if found != count:
        raise SystemExit(f'template changed: expected {count}x, found {found}x: {old[:80]!r}')
    return text.replace(old, new)


def between(text: str, start: str, end: str) -> str:
    if text.count(start) != 1:
        raise SystemExit(f'template changed: {start!r}')
    return text.split(start, 1)[1].split(end, 1)[0]


def build_css(template: str, assets: Path) -> str:
    css = between(template, '<style>', '</style>')
    names = [f'{n}.woff2' for n in FONTS] + ['map.jpg']
    data = re.findall(r'url\(data:([\w/]+);base64,([A-Za-z0-9+/=]+)\)', css)
    if [m for m, _ in data] != ['font/woff2'] * 4 + ['image/jpeg']:
        raise SystemExit('template changed: embedded files')
    for name, (mime, b64) in zip(names, data):
        (assets / name).write_bytes(base64.b64decode(b64))
        css = swap(css, f'data:{mime};base64,{b64}', name)
    css = swap(css, 'font-weight:100 900;', 'font-weight:100 900;font-display:swap;', 4)
    return css + EXTRA_CSS


def build_js(template: str) -> str:
    js = between(template, '<script>', '</script>')
    # Languages are separate pages and Terms/Privacy are real links now.
    start = js.index("  const a=e.target.closest('[data-go]');")
    end = js.index('});', js.index('a[href="#privacy"]'))
    js = (js[:start] + js[end:]).rstrip()
    if not js.endswith('}'):
        raise SystemExit('template changed: end of the script')
    return (js[:-1] + '// as in the template: no page transition while animations are off\n'
            "addEventListener('pageswap',e=>{if(!on)e.viewTransition?.skipTransition()});\n}\n")


def head(lang: str, path: str, title: str, desc: str | None, motion: bool) -> str:
    """`path` is the part after the language base: '' or a legal page."""
    t = LANGS[lang]
    url = SITE + t['base'] + path
    alt = [(code, SITE + v['base'] + path) for code, v in LANGS.items()]
    lines = [
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width,initial-scale=1">',
        f'<title>{escape(title)}</title>',
        f'<meta name="description" content="{escape(desc)}">' if desc else '',
        '<meta name="theme-color" content="#111118">',
        f'<link rel="canonical" href="{url}">',
        *(f'<link rel="alternate" hreflang="{code}" href="{u}">' for code, u in alt),
        f'<link rel="alternate" hreflang="x-default" href="{alt[0][1]}">',
        '<link rel="icon" href="/favicon.ico" sizes="32x32">',
        '<link rel="icon" href="/favicon.svg" type="image/svg+xml">',
        '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
        '<meta property="og:type" content="website">',
        '<meta property="og:site_name" content="Fuzzer">',
        f'<meta property="og:title" content="{escape(title)}">',
        f'<meta property="og:description" content="{escape(desc)}">' if desc else '',
        f'<meta property="og:url" content="{url}">',
        f'<meta property="og:locale" content="{t["locale"]}">',
        f'<meta property="og:image" content="{SITE}/og-{lang}.png">',
        '<meta property="og:image:width" content="1200">',
        '<meta property="og:image:height" content="630">',
        '<meta name="twitter:card" content="summary_large_image">',
        *(f'<link rel="preload" href="/assets/{f}.woff2" as="font" type="font/woff2" crossorigin>'
          for f in FONTS if f.startswith('bricolage') and (lang != 'en' or f == 'bricolage-latin')),
        f'<script>{EARLY}</script>' if motion else '',
        '<link rel="stylesheet" href="/assets/style.css">',
    ]
    return '\n'.join(x for x in lines if x)


def document(lang: str, head_html: str, body: str) -> str:
    return f'<!DOCTYPE html>\n<html lang="{lang}"><head>\n{head_html}\n</head><body>\n{body}\n</body></html>\n'


def link_languages(html: str, path: str) -> str:
    for code, t in LANGS.items():
        html = swap(html, f'href="#{code}" data-go="{code}"', f'href="{t["base"]}{path}" hreflang="{code}"')
    return html


def page_body(template: str, lang: str) -> str:
    body = re.search(rf'<div class="page" data-l="{lang}" lang="{lang}"(?: hidden)?>(.*?</footer>)', template, re.S)
    if not body:
        raise SystemExit(f'template changed: page {lang}')
    html = body[1]
    for doc, slug in DOCS.items():
        html = swap(html, f'href="#{doc}"', f'href="{LANGS[lang]["base"]}{slug}"')
    if not APP_STORE_BADGE:
        html, n = re.subn(r'<span>App Store <b>[^<]*</b></span>', '', html)
        if n != 1:
            raise SystemExit('template changed: App Store badge')
    return html


def markdown(md: str) -> str:
    """Same small Markdown as web/src/core/markdown.ts: headings, paragraphs, lists, bold."""
    def inline(s: str) -> str:
        return ''.join(f'<b>{escape(p)}</b>' if i % 2 else escape(p) for i, p in enumerate(s.split('**')) if p)

    out: list[str] = []
    for chunk in re.split(r'\n(?=#)|\n\s*\n', md.replace('\r', '')):
        para: list[str] = []
        items: list[str] = []

        def flush() -> None:
            if para:
                out.append(f'<p>{inline(" ".join(para))}</p>')
            if items:
                out.append('<ul>' + ''.join(f'<li>{inline(i)}</li>' for i in items) + '</ul>')
            para.clear()
            items.clear()

        for line in map(str.strip, chunk.split('\n')):
            if not line:
                continue
            if h := re.match(r'(#+)\s+(.*)$', line):
                flush()
                tag = 'h1' if len(h[1]) == 1 else 'h2'
                out.append(f'<{tag}>{inline(h[2])}</{tag}>')
            elif li := re.match(r'[-*]\s+(.*)$', line):
                if not items:
                    flush()
                items.append(li[1])
            elif items:
                items[-1] += f' {line}'
            else:
                para.append(line)
        flush()
    return '\n'.join(out)


def legal_page(body: str, lang: str, doc: str) -> str:
    slug, t = DOCS[doc], LANGS[lang]
    text = markdown((LEGAL / f'{doc}.{lang}.md').read_text(encoding='utf-8'))
    title = re.search(r'<h1>(.*?)</h1>', text)[1]
    header = link_languages(body[:body.index('<main>')], slug)
    # No script and no animations here, so no switch for them either.
    footer = re.sub(r'<button type="button" class="mo".*?</button>', '', body[body.index('<footer>'):])
    arrow = ('<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" '
             'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>')
    html = (f'<div class="page">{header}<main class="legal">'
            f'<a class="back" href="{t["base"]}" aria-label="{t["back"]}">{arrow}</a>\n{text}\n</main>\n{footer}</div>')
    return document(lang, head(lang, slug, f'{title} – Fuzzer', None, motion=False), html)


def build(out: Path) -> None:
    template = (WEB / 'predloha.html').read_text(encoding='utf-8')
    if out.exists():
        shutil.rmtree(out)
    assets = out / 'assets'
    assets.mkdir(parents=True)

    def write(path: str, text: str) -> None:
        target = out / path.lstrip('/')
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding='utf-8', newline='\n')

    write('assets/style.css', build_css(template, assets))
    # Inline as in the template: with class `m` set and the script missing, the content would stay hidden.
    script = f'<script>{build_js(template)}</script>'
    for name in ('favicon.svg', 'favicon.ico', 'apple-touch-icon.png'):
        shutil.copy(BRAND / name, out / name)
    for lang, t in LANGS.items():
        shutil.copy(WEB / f'obrazky/og-{lang}.png', out / f'og-{lang}.png')
        body = page_body(template, lang)
        write(t['base'] + 'index.html', document(
            lang, head(lang, '', t['title'], t['desc'], motion=True),
            f'<div class="page">{link_languages(body, "")}</div>\n{script}'))
        for doc, slug in DOCS.items():
            write(f'{t["base"]}{slug}index.html', legal_page(body, lang, doc))
    print(f'built {sum(1 for f in out.rglob("*") if f.is_file())} files in {out}')


if __name__ == '__main__':
    build(Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT / 'landing/dist')
