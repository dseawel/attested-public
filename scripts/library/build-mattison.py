"""Build Mark M. Mattison's public-domain translations for Other writings from the text of his pages
(luminescence-llc.net/gospels/<page>), saved as one JSON file {page: {title, text}} by the browser.

    python3 scripts/library/build-mattison.py mattison-texts.json

The Nag Hammadi books (Mary, Judas, Philip, Truth) come in titled sections of paragraphs, with the manuscript's page
numbers in the text: they're kept as markers, ⟦8⟧. Peter and the infancy gospels number their verses, (1), (2).
"""
import json, os, re, sys

d = json.load(open(sys.argv[1]))
out = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'data', 'library')
SPACE = '\xa0'

def src(page, note):
    return {'part': 'English', 'name': 'Mark M. Mattison, a public domain translation', 'url': f'https://www.luminescence-llc.net/gospels/{page}', 'license': 'Public domain', 'note': note}

def body(t):
    """The translation itself: from the first heading after the notes at the top, to the notes at the end."""
    lines = t.split('\n')
    start = next(i for i, l in enumerate(lines) if 'earns commissions' in l) + 1
    end = next((i for i, l in enumerate(lines) if i > start and l.strip() in ('Notes on Translation', 'Notes', 'SUPPORT')), len(lines))
    L = lines[start:end]
    if any(l.strip() == 'Symbols' for l in L[:4]):  # skip the key to the symbols, up to the gap after it
        i = next(i for i, l in enumerate(L) if l.strip() == 'Symbols') + 1
        while i < len(L) and not L[i].strip():
            i += 1
        while i < len(L) and L[i].strip():
            i += 1
        L = L[i:]
    return L

GAP = re.compile(r'^Pages? .* (is|are) missing\.?$')

def blocks(L):
    """(kind, text): 'head' for a line after a spacer that is short and stands alone, else 'para'."""
    out, prev_spacer = [], True
    for i, l in enumerate(L):
        if not l.strip():
            if l:  # a spacer line (a lone space): a new section may follow
                prev_spacer = True
            continue
        s = l.strip().replace(SPACE, ' ')
        nxt = L[i + 1] if i + 1 < len(L) else ''
        if prev_spacer and len(s) < 70 and not re.match(r'^[\(\["“]', s) and not GAP.match(s):
            out.append(['head', s])
        else:
            out.append(['para', s])
        prev_spacer = False
    return out

def subscript(bl):
    """The closing title ("The Gospel / According to Mary"): short lines after the last real paragraph."""
    k = len(bl)
    while k and len(bl[k - 1][1]) < 30 and not bl[k - 1][1].endswith('.'):
        k -= 1
    tail = ' '.join(x[1] for x in bl[k:])
    return bl[:k], tail or None

def pages(text, state):
    """Mark the manuscript's page numbers, which run in order (allowing for lost pages)."""
    def rep(m):
        n = int(m.group(1))
        if state['p'] is None or state['p'] < n <= state['p'] + 6:
            state['p'] = n
            return f'⟦{n}⟧'
        return m.group(0)
    return re.sub(r'(?<![\w\[(/,.])(\d{1,3})(?=[\s' + SPACE + r'])', rep, text)

def nag(page, slug, name, full, first_page, note):
    bl, sub = subscript(blocks(body(d[page]['text'])))
    st = {'p': first_page - 1}
    chapters, cur = [], None
    for kind, t in bl:
        if kind == 'head':
            cur = {'n': len(chapters) + 1, 'title': t, 'verses': []}
            chapters.append(cur)
            continue
        if cur is None:
            cur = {'n': 1, 'title': 'Opening', 'verses': []}
            chapters.append(cur)
        v = {'v': len(cur['verses']) + 1, 'label': '', 'en': pages(t, st)}
        if GAP.match(t):
            v['gap'] = 1
            v['en'] = t
            m = re.search(r'through (\d+)|Page (\d+)', t)
            if m:
                st['p'] = int(m.group(1) or m.group(2))
        cur['verses'].append(v)
    if chapters and chapters[0]['title'] == 'Opening' and all(v.get('gap') for v in chapters[0]['verses']) and len(chapters) > 1:
        chapters[1]['verses'] = chapters[0]['verses'] + chapters[1]['verses']  # "Pages 1 through 6 are missing" opens the next part
        chapters = chapters[1:]
    for i, c in enumerate(chapters, 1):
        c['n'] = i
        for j, v in enumerate(c['verses'], 1):
            v['v'] = j
    save(slug, name, full, chapters, src(page, note), flow='para', subscript=sub)

def numbered(page, slug, name, full, note, chaptered):
    bl = blocks(body(d[page]['text']))
    chapters, cur, last, appendix = [], None, None, None
    for kind, t in bl:
        m = re.match(r'^Chapter (\d+): (.*)$', t)
        if t.startswith('Appendix:'):  # the Protevangelium's shorter version of 18-21: one part, its verses labelled
            appendix = {'n': len(chapters) + 1, 'title': t.split(':', 1)[1].strip(), 'verses': []}
            chapters.append(appendix)
            cur, last = appendix, None
            continue
        if appendix is not None:
            if m:
                appendix['sub'] = int(m.group(1))
                last = None
                continue
            parts = re.split(r'\((\d+)\)\s*', t)
            if parts[0].strip():
                if last:
                    last['en'] += '\n' + parts[0].strip()
                else:
                    appendix.setdefault('note', parts[0].strip())
            for n, x in zip(parts[1::2], parts[2::2]):
                last = {'v': len(appendix['verses']) + 1, 'label': f"{appendix.get('sub', '')}.{n}", 'en': x.strip()}
                appendix['verses'].append(last)
            continue
        if (kind == 'head' and not chaptered) or m:
            cur = {'n': len(chapters) + 1, 'title': m.group(2) if m else t, 'verses': []}
            chapters.append(cur)
            if m:  # a new chapter; a section title in Peter can fall mid-verse, and the verse carries on
                last = None
            continue
        parts = re.split(r'\((\d+)\)\s*', t)
        if parts[0].strip():  # text before any verse number: carries on the last verse, or a note on the chapter
            if last:
                last['en'] += '\n' + parts[0].strip()
            else:
                cur.setdefault('note', parts[0].strip())
        for n, x in zip(parts[1::2], parts[2::2]):
            last = {'v': int(n), 'en': x.strip()}
            cur['verses'].append(last)
    for c in chapters:
        c.pop('sub', None)
        c['verses'] = [v for v in c['verses'] if v['en']]
        if not c['verses'] and c.get('note'):  # an unnumbered chapter (Infancy Thomas's prologue)
            c['verses'] = [{'v': 1, 'en': c.pop('note')}]
    save(slug, name, full, chapters, src(page, note))

def save(slug, name, full, chapters, s, **extra):
    # Short enough to read on one page, each part under its own heading.
    data = {'slug': slug, 'name': name, 'full': full, 'unit': 'chapter', 'lang': None, 'onePage': True, 'chapters': chapters, 'sources': [s]}
    data.update({k: v for k, v in extra.items() if v})
    json.dump(data, open(os.path.join(out, f'{slug}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(slug, len(chapters), 'parts', sum(len(c['verses']) for c in chapters), 'paragraphs/verses', '| ends:', extra.get('subscript'))

nag('mary', 'gospel-of-mary', 'Gospel of Mary', 'The Gospel of Mary', 7, 'From the Coptic of the Berlin Codex (Papyrus Berolinensis 8502). Numbers in the text are the codex’s pages; [ ] marks a gap.')
nag('judas', 'gospel-of-judas', 'Gospel of Judas', 'The Gospel of Judas', 33, 'From the Coptic of Codex Tchacos. Numbers in the text are the codex’s pages; [ ] marks a gap.')
nag('philip', 'gospel-of-philip', 'Gospel of Philip', 'The Gospel of Philip', 51, 'From the Coptic of Nag Hammadi Codex II. Numbers in the text are the codex’s pages; [ ] marks a gap. Section titles are the translator’s.')
nag('truth', 'gospel-of-truth', 'Gospel of Truth', 'The Gospel of Truth', 16, 'From the Coptic of Nag Hammadi Codex I. Numbers in the text are the codex’s pages; [ ] marks a gap. Section titles are the translator’s.')
numbered('peter', 'gospel-of-peter', 'Gospel of Peter', 'The Gospel of Peter', 'From the Greek of the Akhmim fragment. Section titles are the translator’s.', False)
numbered('infancyjames', 'protevangelium', 'Protevangelium of James', 'The Infancy Gospel of James', 'Principally from the critical Greek text of Émile de Strycker. Chapter titles are the translator’s.', True)
numbered('infancythomas', 'infancy-thomas', 'Infancy Gospel of Thomas', 'The Infancy Gospel of Thomas', 'From the earliest complete Greek manuscript, Hagios Saba 259. Chapter titles are the translator’s.', True)
