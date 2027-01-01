"""Build public-domain translations kept on earlychristianwritings.com, from the pages' HTML saved by the browser
as one JSON file {page: {html}}.

    python3 scripts/library/build-ecw.py ecw-texts.json

M. R. James, The Apocryphal New Testament (1924): the Acts of Paul and Thecla, and 3 Corinthians. R. H. Charles,
The Ascension of Isaiah (1900, revised 1917). The Muratorian Fragment, from the Ante-Nicene Fathers, vol. 5 (1886).
"""
import html, json, os, re, sys

d = json.load(open(sys.argv[1]))
out = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'data', 'library')

def text(h):
    h = re.sub(r'(?is)<(script|style|ins)\b.*?</\1>', '', h)
    h = re.sub(r'(?i)<br\s*/?>', '\n', h)
    h = re.sub(r'(?i)</p>|<p[^>]*>', '\n\n', h)
    t = html.unescape(re.sub(r'<[^>]+>', '', h))
    return re.sub(r'\n{3,}', '\n\n', t)

def paras(t):
    return [re.sub(r'\s+', ' ', p.replace('- ', '-') if False else p).strip() for p in re.split(r'\n\s*\n', t) if p.strip()]

def split_numbered(ps, first=1):
    """Paragraphs whose verses are numbered in the running text: a number counts as a verse only if it comes next
    (or close), so numbers in James's notes and in the story stay where they are."""
    verses, cur = [], None
    want = first
    for p in ps:
        toks = re.split(r'(?:(?<=[\s\[])|^)(\d{1,2})\.? (?=[A-Z(\[‘"a-z])', ' ' + p)
        head = toks[0].strip()
        if head:
            if cur:
                cur['en'] += '\n' + head
            else:
                cur = {'v': want - 1 if want > 1 else 0, 'en': head}
                verses.append(cur)
        for n, x in zip(toks[1::2], toks[2::2]):
            n = int(n)
            if want <= n <= want + 1 and cur is not None or (cur is None and n == want):
                cur = {'v': n, 'en': x.strip()}
                verses.append(cur)
                want = n + 1
            elif cur is not None:
                cur['en'] += f' {n} {x.strip()}'
            else:
                cur = {'v': 0, 'en': f'{n} {x.strip()}'}
                verses.append(cur)
    for i, v in enumerate(verses):
        v['en'] = re.sub(r'(\w)- (\w)', r'\1\2', v['en']).strip()
        if v['en'].endswith('[') and i + 1 < len(verses):  # "[14 Milan MS. ...": the bracket opens the next verse
            v['en'] = v['en'][:-1].rstrip()
            verses[i + 1]['en'] = '[' + verses[i + 1]['en']
    return verses

def save(slug, name, full, chapters, sources, **extra):
    data = {'slug': slug, 'name': name, 'full': full, 'unit': 'chapter', 'lang': None, 'chapters': chapters, 'sources': sources}
    data.update(extra)
    json.dump(data, open(os.path.join(out, f'{slug}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(slug, len(chapters), 'chapters', sum(len(c['verses']) for c in chapters), 'verses')

JAMES = {'part': 'English', 'name': 'M. R. James, The Apocryphal New Testament (Oxford, 1924)', 'url': 'https://www.earlychristianwritings.com/', 'license': 'Public domain',
         'note': 'Words in capitals are found only in some of the ancient versions; James’s notes on the versions are kept in brackets.'}

# The Acts of Paul and Thecla: from "1 When Paul went up unto Iconium" to Thecla's death (43).
ap = text(d['actspaul']['html'])
# Misprints in the page's verse numbers.
ap = ap.replace('38 But Thecla, being taken', '33 But Thecla, being taken').replace('86 And whoso', '36 And whoso')
a = ap.index('1 When Paul went up unto Iconium')
b = ap.index('A good many manuscripts add', a)
thecla = split_numbered(paras(ap[a:b]))
save('paul-and-thecla', 'Acts of Paul and Thecla', 'The Acts of Paul and Thecla, from the Acts of Paul', [{'n': 1, 'verses': thecla}], [JAMES])

# 3 Corinthians: the Corinthians' letter to Paul, how it reached him, and his reply.
a = ap.index('I. 1 Stephanus')
b = ap.index('[Laon adds', a)
parts = re.split(r'\n\s*(?:I|II|III)\.\s?(?=1 )', '\n' + ap[a:b])
parts = [p for p in parts if p.strip()]
titles = ['The Corinthians to Paul', 'The letter reaches Paul', 'Paul to the Corinthians']
chs = [{'n': i + 1, 'title': titles[i], 'verses': split_numbered(paras(p))} for i, p in enumerate(parts)]
save('3-corinthians', '3 Corinthians', 'The Corinthians’ letter to Paul, and Paul’s reply (the “Third Epistle to the Corinthians”)', chs, [JAMES])

# The Ascension of Isaiah: CHAPTER 1-11, verses "2." onward; each chapter's first verse is unnumbered.
asc = text(d['ascension']['html'])
a = asc.index('CHAPTER 1')
end = asc.rfind('CHAPTER 11')
end = asc.index('\n\n\t', end) if '\n\n\t' in asc[end:] else len(asc)
chs = []
for m in re.finditer(r'CHAPTER (\d+)\s*\n(.*?)(?=CHAPTER \d+\s*\n|\Z)', asc[a:end], re.S):
    vs = split_numbered(paras(m.group(2)), first=2)
    if vs and vs[0]['v'] == 1:
        pass
    elif vs:
        vs[0]['v'] = 1
    chs.append({'n': int(m.group(1)), 'verses': vs})
save('ascension-of-isaiah', 'Ascension of Isaiah', 'The Ascension of Isaiah', chs,
     [{'part': 'English', 'name': 'R. H. Charles, The Ascension of Isaiah (1900; revised 1917)', 'url': 'https://www.earlychristianwritings.com/text/ascension.html', 'license': 'Public domain'}])

# The Muratorian Fragment: four paragraphs; the translators' footnote numbers (22-39) are taken out.
mu = text(d['muratorian']['html'])
a = mu.index('I. ...those things')
b = mu.index('\n22 An acephalous', a)
ps = paras(mu[a:b])
vs = []
for i, p in enumerate(ps, 1):
    p = re.sub(r'^(I\.|\d\.)\s*', '', p)
    p = re.sub(r'(?<=[A-Za-z.,;:"\'\)!?])(2[2-9]|3\d)(?=[\s,.;:"\-]|$)', '', p)
    p = p.replace('Oid Testament', 'Old Testament').replace(',-', ', ').replace(';-', '; ').replace('-i.e.,', ', that is,')
    vs.append({'v': i, 'en': re.sub(r'\s+', ' ', p).strip()})
save('muratorian', 'Muratorian Fragment', 'The Muratorian Fragment: the oldest surviving list of New Testament books', [{'n': 1, 'verses': vs}],
     [{'part': 'English', 'name': 'S. P. Tregelles’s Latin text, translated in the Ante-Nicene Fathers, vol. 5 (1886)', 'url': 'https://www.earlychristianwritings.com/text/muratorian.html', 'license': 'Public domain', 'note': 'The fragment begins mid-sentence: its first page is lost.'}])
