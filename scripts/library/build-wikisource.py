"""Build public-domain translations saved from Wikisource (one JSON of parsed page HTML) and pseudepigrapha.com.

    python3 scripts/library/build-wikisource.py wikisource-texts.json pseudepigrapha-jubilees.json

1 Enoch: R. H. Charles, The Book of Enoch (1917). Jubilees: R. H. Charles, in The Apocrypha and Pseudepigrapha of
the Old Testament (1913). The Diatessaron: Hope W. Hogg's translation of the Arabic, Ante-Nicene Fathers vol. 9
(1896). Laodiceans: M. R. James (1924). Papias: the Ante-Nicene Fathers, vol. 1 (1885).
"""
import html, json, os, re, sys

ws = json.load(open(sys.argv[1]))
jub = json.load(open(sys.argv[2]))
out = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'data', 'library')

def text(h, keep_refs=False):
    h = re.sub(r'(?is)<(script|style)\b.*?</\1>', '', h).replace('\r', '')
    if not keep_refs:
        h = re.sub(r'(?s)<sup[^>]*class="reference".*?</sup>', '', h)
    h = re.sub(r'(?s)<ol class="references".*', '', h)
    h = re.sub(r'(?i)<br\s*/?>', '\n', h)
    h = re.sub(r'(?i)</p>|<p[^>]*>|</div>|</dd>|</li>|<h\d[^>]*>|</h\d>', '\n\n', h)
    t = html.unescape(re.sub(r'<[^>]+>', '', h)).replace('​', '').replace('[edit]', '⟨edit⟩')
    return re.sub(r'\n{3,}', '\n\n', t)

def save(slug, name, full, chapters, sources, **extra):
    data = {'slug': slug, 'name': name, 'full': full, 'unit': 'chapter', 'lang': None, 'chapters': chapters, 'sources': sources}
    data.update(extra)
    json.dump(data, open(os.path.join(out, f'{slug}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(slug, len(chapters), 'chapters', sum(len(c['verses']) for c in chapters), 'verses')

def numbered(body, pattern, first=1):
    """Split running text at verse numbers that come in order; text before the first number belongs to verse 1."""
    verses, want, cur = [], first, None
    toks = re.split(pattern, body)
    head = toks[0].strip()
    if head:
        cur = {'v': first, 'en': head}
        verses.append(cur)
        want = first + 1
    for n, x in zip(toks[1::2], toks[2::2]):
        k = int(n)
        if want <= k <= want + 2:
            cur = {'v': k, 'en': x.strip()}
            verses.append(cur)
            want = k + 1
        elif cur:
            cur['en'] += f' {n}. {x.strip()}'
    for v in verses:
        v['en'] = re.sub(r'[ \t\xa0]+', ' ', re.sub(r'\n\s*\n', '\n', v['en'])).strip().replace('⟨edit⟩', '')
    return [v for v in verses if v['en']]

# 1 Enoch: one page per chapter; the section headings above "CHAPTER" are kept as the chapter's note; the poetry
# keeps its lines.
chs = []
for title in sorted(ws['enoch'], key=lambda t: int(t.rsplit(' ', 1)[1])):
    t = text(ws['enoch'][title])
    n = int(title.rsplit(' ', 1)[1])
    m = re.search(r'\n\s*CHAPTER [IVXLC]+\.?\s*\n', t)
    if not m:
        print('no chapter heading in', title); continue
    pre = t[:m.start()].replace('⟨edit⟩', '')
    pre = pre[pre.rfind(f'Chapter {n:02d}') + 11:] if f'Chapter {n:02d}' in pre else pre
    heads = [re.sub(r'\s+', ' ', x).strip() for x in pre.split('\n\n') if x.strip() and not re.search(r'Book of Enoch|Chapter \d|^\d+$|^[←→]$|Table of contents', x)]
    body = t[m.end():]
    body = re.split(r'\n\s*(?:Notes|Footnotes|References)\s*\n', body)[0]
    body = '\n\n'.join(p for p in body.split('\n\n') if '⟨edit⟩' not in p)  # section headings inside a chapter
    vs = numbered(body, r'(?:(?<=\s)|^)(\d{1,3})[a-z]?\. ')
    c = {'n': n, 'verses': vs}
    if heads:
        c['note'] = ' · '.join(heads[-2:])
    chs.append(c)
save('1-enoch', '1 Enoch', 'The Book of Enoch', chs, [{
    'part': 'English', 'name': 'R. H. Charles, The Book of Enoch (London: SPCK, 1917), from Wikisource', 'url': 'https://en.wikisource.org/wiki/The_Book_of_Enoch_(Charles)',
    'license': 'Public domain', 'note': 'Charles marks his corrections of the Ethiopic: ⌈ ⌉ words supplied from another version, † † a corrupt passage, [ ] words he judged added later.'}])

# Jubilees: Charles's summary of each chapter is its note; the text comes in paragraphs without verse numbers.
chs = []
for n in range(1, 51):
    t = text(jub[str(n)])
    t = t.split('\nChapter: 1 |')[0]
    t = re.sub(r'^\s*Jubilees \d+\s*', '', t)
    t = t.replace('The Book of Jubilees', '', 1)
    ps = [re.sub(r'\s+', ' ', p).strip() for p in t.split('\n\n') if p.strip()]
    ps = [re.sub(r'\[Chapter \d+\]\s*', '', p).strip() for p in ps]
    ps = [p for p in ps if p]
    merged = []
    for p in ps:  # a paragraph cut by a page break carries on in lower case
        if merged and p[:1].islower():
            merged[-1] += ' ' + p
        else:
            merged.append(p)
    ps = merged
    note = ps.pop(0) if ps and n > 1 or (ps and re.search(r'\d+(-\d+)?\.\s*$', ps[0])) else None
    c = {'n': n, 'verses': [{'v': i, 'label': '', 'en': p} for i, p in enumerate(ps, 1)]}
    if note:
        c['note'] = note
    chs.append(c)
save('jubilees', 'Jubilees', 'The Book of Jubilees', chs, [{
    'part': 'English', 'name': 'R. H. Charles, in The Apocrypha and Pseudepigrapha of the Old Testament, vol. 2 (Oxford, 1913), as scanned and edited by Joshua Williams', 'url': 'https://www.pseudepigrapha.com/jubilees/index.htm',
    'license': 'Public domain', 'note': 'Each chapter opens with Charles’s summary of it. This copy has no verse numbers; the years “Anno Mundi” in brackets are his.'}], flow='para')

# The Diatessaron: 55 sections; Hogg's numbers in brackets count the lines of the Arabic, and serve as its verses.
chs = []
for title in sorted(ws['diatessaron'], key=lambda t: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'].index(t) if False else 0):
    pass
ROMAN = lambda r: sum({'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100}[c] * (-1 if i + 1 < len(r) and {'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100}[c] < {'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100}[r[i + 1]] else 1) for i, c in enumerate(r))
for title in sorted(ws['diatessaron'], key=lambda t: ROMAN(t.rsplit(' ', 1)[1])):
    n = ROMAN(title.rsplit(' ', 1)[1])
    t = text(ws['diatessaron'][title])
    m = re.search(r'\n\s*Section [IVXL]+\.\s*\n', t)
    body = t[m.end():] if m else t
    body = re.split(r'\n\s*(?:Footnotes|References)\s*\n', body)[0]
    body = re.sub(r'\[Arabic, p\. \d+\]\s*', '', body)
    body = re.sub(r'\[(\d+), \d+\]', r'[\1]', body)
    vs = numbered(body, r'\[(\d{1,3})\]\s*')
    for v in vs:
        v['en'] = re.sub(r'\s+', ' ', v['en']).strip()
    chs.append({'n': n, 'verses': vs})
save('diatessaron', 'Diatessaron', 'The Diatessaron of Tatian: the four Gospels woven into one', chs, [{
    'part': 'English', 'name': 'Hope W. Hogg, from the Arabic version, in the Ante-Nicene Fathers, vol. 9 (1896), from Wikisource', 'url': 'https://en.wikisource.org/wiki/Ante-Nicene_Fathers/Volume_IX/The_Diatessaron_of_Tatian',
    'license': 'Public domain', 'note': 'Verse numbers are Hogg’s count of the lines of the Arabic, so they can fall mid-sentence. Words in italics in his edition, added for sense, appear plain here.', 'changes': 'His footnotes, which name the Gospel verse behind each phrase, are left out for now.'}])

# Laodiceans: James's short introduction is the note.
t = text(ws['other']['The Apocryphal New Testament (1924)/Epistles/The Epistle to the Laodiceans'])
a = t.index('EPISTLE TO THE LAODICEANS')
intro, body = t[a:].split('\n\n', 2)[1], t[a:].split('\n\n', 2)[2]
vs = [{'v': int(m.group(1)), 'en': re.sub(r'\s+', ' ', m.group(2)).strip()} for m in re.finditer(r'(?m)^\s*(\d{1,2}) (.+?)(?=\n\s*\d{1,2} |\Z)', body, re.S)]
vs = [v for v in vs if v['v'] <= 20]
save('laodiceans', 'Letter to the Laodiceans', 'The Epistle of Paul to the Laodiceans', [{'n': 1, 'verses': vs, 'note': re.sub(r'\s+', ' ', intro).strip()}], [{
    'part': 'English', 'name': 'M. R. James, The Apocryphal New Testament (Oxford, 1924), from Wikisource', 'url': 'https://en.wikisource.org/wiki/The_Apocryphal_New_Testament_(1924)/Epistles/The_Epistle_to_the_Laodiceans',
    'license': 'Public domain', 'note': 'The note at the top is James’s.'}])

# Papias: ten fragments, as later writers quote them; their framing words are in brackets.
t = text(ws['other']['Ante-Nicene Fathers/Volume I/Fragments of Papias'])
t = t[t.index('Fragments of Papias\n\n') + 20:]
t = t.split('↑')[0].split('\nReferences')[0]
ps = [re.sub(r'\s+', ' ', p).strip() for p in t.split('\n\n') if p.strip()]
chs, cur = [], None
for p in ps:
    m = re.match(r'^([IVX]+)\.\s*(.*)$', p)
    if m and len(p) < 80:
        cur = {'n': len(chs) + 1, 'title': f'Fragment {m.group(1)}' + (f': {m.group(2).rstrip(".")}' if m.group(2) else ''), 'verses': []}
        chs.append(cur)
    elif cur is not None:
        if cur['verses'] and p[:1].islower():
            cur['verses'][-1]['en'] += ' ' + p
        else:
            cur['verses'].append({'v': len(cur['verses']) + 1, 'label': '', 'en': p})
save('papias', 'Papias (fragments)', 'The Fragments of Papias, bishop of Hierapolis', chs, [{
    'part': 'English', 'name': 'Ante-Nicene Fathers, vol. 1 (1885), from Wikisource', 'url': 'https://en.wikisource.org/wiki/Ante-Nicene_Fathers/Volume_I/Fragments_of_Papias',
    'license': 'Public domain', 'note': 'Papias’s five books are lost; these are the passages later writers quoted. Words in brackets are theirs, or the editors’. Fragment X comes from a medieval dictionary by a later Papias.'}], onePage=True, flow='para')
