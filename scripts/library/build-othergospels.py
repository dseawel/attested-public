"""Build Nag Hammadi texts from Other Gospels (othergospels.com): Samuel Zinner's translations from the Coptic, edited
by Mark Mattison, which Other Gospels dedicates to the public domain (othergospels.com/about/#mission). Their
introductions and footnotes are not covered by that dedication, so neither is used here.

The browser saves the site's own data, /<page>/zinner.json, as one file {page: {name, full_name, url, chapters:
[{title, body, footers}]}}, taking the Codex II copy where a page has several (Codex V for the First Apocalypse of
James). Then:

    python3 scripts/library/build-othergospels.py othergospels-nh.json

Each chapter keeps the translators' title. Verses are numbered in order within each chapter: the site's own numbers
are still being revised and skip or repeat in places. The codex's page numbers become markers, ⟦101⟧.
"""
import json, os, re, sys

d = json.load(open(sys.argv[1]))
out = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'data', 'library')

# page on othergospels.com: (slug, name, full name, where the text comes from)
TEXTS = {
    'john': ('secret-book-of-john', 'Secret Book of John', 'The Secret Book of John', 'Nag Hammadi Codex II, the longer version'),
    'james': ('secret-book-of-james', 'Secret Book of James', 'The Secret Book of James', 'Nag Hammadi Codex I'),
    'contender': ('book-of-thomas', 'Book of Thomas', 'The Book of Thomas', 'Nag Hammadi Codex II'),
    'dialogue': ('dialogue-of-the-savior', 'Dialogue of the Savior', 'The Dialogue of the Savior', 'Nag Hammadi Codex III'),
    'thunder': ('thunder-perfect-mind', 'Thunder, Perfect Mind', 'The Thunder, Perfect Mind', 'Nag Hammadi Codex VI'),
    'resurrection': ('treatise-on-the-resurrection', 'Treatise on the Resurrection', 'The Treatise on the Resurrection', 'Nag Hammadi Codex I'),
    'archons': ('reality-of-the-rulers', 'Reality of the Rulers', 'The Reality of the Rulers', 'Nag Hammadi Codex II'),
    'origin': ('origin-of-the-world', 'On the Origin of the World', 'On the Origin of the World', 'Nag Hammadi Codex II'),
    '2apeter': ('coptic-apocalypse-of-peter', 'Apocalypse of Peter (Coptic)', 'The Apocalypse of Peter', 'Nag Hammadi Codex VII'),
    '1james': ('first-apocalypse-of-james', 'First Apocalypse of James', 'The First Apocalypse of James', 'Nag Hammadi Codex V'),
    # A second batch, saved the same way as othergospels-nh2.json (Codex III for Sophia's first part and Eugnostos,
    # Codex VIII for Peter to Philip; the rest of the Sophia follows the Berlin Codex, so its page marks are left out).
    'sophia': ('sophia-of-jesus-christ', 'Sophia of Jesus Christ', 'The Sophia of Jesus Christ', 'Nag Hammadi Codex III and the Berlin Codex'),
    'eugnostos': ('eugnostos', 'Eugnostos', 'Eugnostos the Blessed', 'Nag Hammadi Codex III'),
    'silvanus': ('teachings-of-silvanus', 'Teachings of Silvanus', 'The Teachings of Silvanus', 'Nag Hammadi Codex VII'),
    'peter-philip': ('letter-of-peter-to-philip', 'Letter of Peter to Philip', 'The Letter of Peter to Philip', 'Nag Hammadi Codex VIII'),
    '3seth': ('three-steles-of-seth', 'Three Steles of Seth', 'The Three Steles of Seth', 'Nag Hammadi Codex VII'),
}
NO_PAGES = {'sophia'}  # pages from two codices: no page marks
POEMS = {'thunder', '3seth'}

NUM = re.compile(r'^((?:\s*(?:<\w+>|«[^»]*»))*)\s*\*\*(\d+)\.\*\*\s*')  # tags or a page mark may come first

def clean(s):
    s = re.sub(r'<table[^>]*>(.*?)</table>', lambda m: re.sub(r'</td>\s*<td>', ' ', m.group(1)).replace('</tr>', '\n'), s, flags=re.S)  # a table: a line per row
    s = re.sub(r'«(\d+)(?:\|[^»]*)?»\s*', lambda m: f'⟦{m.group(1)}⟧ ', s)   # the codex's page
    s = re.sub(r'«[^»]*»\s*', '', s)
    s = re.sub(r'\{([^{}|]*?)\s*\|\s*[^{}]*\}', r'(\1)', s)               # a cross-reference: {Psalm 1:3 | /bible/…}
    s = re.sub(r'\{([^{}]*?):\d+\}', r'\1', s)                             # a footnote's anchor: keep the words
    s = re.sub(r'</?\w+/?>', '', s)                                        # red letters, speakers, quotes, italics
    s = s.replace('\t', '')
    s = re.sub(r'[ \xa0]+', ' ', s)
    s = re.sub(r' *\n *', '\n', s)
    s = re.sub(r'\n{2,}', '\n', s)
    return s.strip()

for page, (slug, name, full, codex) in TEXTS.items():
    if page not in d:
        continue
    t = d[page]
    chapters, sub = [], []
    last = len(t['chapters']) - 1
    for ci, c in enumerate(t['chapters']):
        verses = []
        def centered(m):
            inner = m.group(1)
            if 'missing' in inner:                       # a gap in the codex: a line of its own
                return '[' + re.sub(r'[\[\]「」]', '', clean(inner)).strip() + ']'
            if ci < last or re.match(r'\s*\*\*\d+\.\*\*', inner):  # a title midway, or a numbered last line: keep it in the text
                return inner
            sub.append(clean(inner)); return ''          # the closing title
        for raw in c['body']:
            if page in NO_PAGES:
                raw = re.sub(r'«[^»]*»\s*', '', raw)
            raw = re.sub(r'^((?:«[^»]*»\s*)*)(.+?)\n\n(\*\*1\.\*\*)', r'\3 \1\2\n', raw, flags=re.S)  # an incipit before verse 1
            raw = re.sub(r'<center>(.*?)</center>', centered, raw, flags=re.S)
            m = NUM.match(raw)
            text = clean(NUM.sub(r'\1 ', raw, count=1) if m else raw)
            if not text:
                continue
            if m or not verses:
                verses.append({'v': len(verses) + 1, 'en': text})
            else:  # an unnumbered line carries on the verse before it
                verses[-1]['en'] += '\n' + text
        if verses:
            chapters.append({'n': len(chapters) + 1, 'title': clean(c['title']), 'verses': verses})
    note = (f'From the Coptic of {codex}. Translated by Samuel Zinner and edited by Mark Mattison for Other Gospels, '
            'who dedicate it to the public domain. ' + ('' if page in NO_PAGES else 'Numbers in ⟦ ⟧ are the codex’s pages; ') + '[ ] marks a gap in the papyrus. '
            'Chapter titles are the translators’; verse numbers are Attested’s.')
    s = {'part': 'English', 'name': 'Samuel Zinner, ed. Mark Mattison (Other Gospels), a public domain translation',
         'url': t['url'], 'license': 'Public domain', 'note': note}
    data = {'slug': slug, 'name': name, 'full': full, 'unit': 'chapter', 'lang': None, 'onePage': True,
            'chapters': chapters, 'sources': [s]}
    if page in POEMS:  # a poem: each verse on its own line
        data['flow'] = 'poem'
    if sub:
        data['subscript'] = '\n'.join(x for x in sub if x)
    json.dump(data, open(os.path.join(out, f'{slug}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f"{slug}: {len(chapters)} parts, {sum(len(c['verses']) for c in chapters)} verses | ends: {data.get('subscript')}")
