"""Find where Chronicles retells Samuel–Kings, from the Hebrew.

Every verse of 1–2 Chronicles is scored against every verse of 1–2 Samuel and 1–2 Kings by the Strong's
numbers they share, each weighted by how rare it is (so "and", "the king", "Israel" count for little).
A verse's best match above a threshold links it; runs of linked verses that move forward together in both
books become one parallel passage. Output: pipeline/ot-parallels.json (and a printed table to check by eye).
"""
import json, math, os, re, sys
from collections import Counter, defaultdict

DATA = os.path.join(os.path.dirname(__file__), '..', 'public', 'data')
SK = [('1-samuel', 31), ('2-samuel', 24), ('1-kings', 22), ('2-kings', 25)]
CH = [('1-chronicles', 29), ('2-chronicles', 36)]

def verses(slug, n):
    out = []
    for c in range(1, n + 1):
        d = json.load(open(os.path.join(DATA, f'{slug}-{c:02d}.json')))
        for v in d['verses']:
            ss = [w.get('s') for w in v.get('words', []) if w.get('s')]
            out.append(((slug, c, v['v']), ss))
    return out

sk = [x for b in SK for x in verses(*b)]
ch = [x for b in CH for x in verses(*b)]
allv = sk + ch
df = Counter(s for _, ss in allv for s in set(ss))
N = len(allv)
idf = {s: math.log(N / k) for s, k in df.items()}

def vec(ss):
    c = Counter(ss)
    return {s: n * idf[s] for s, n in c.items()}

skv = [(r, vec(ss)) for r, ss in sk]
inv = defaultdict(list)
for i, (_, v) in enumerate(skv):
    for s in v: inv[s].append(i)
norm = [math.sqrt(sum(x * x for x in v.values())) or 1 for _, v in skv]

def best(v):
    nv = math.sqrt(sum(x * x for x in v.values())) or 1
    acc = defaultdict(float)
    for s, x in v.items():
        if idf[s] < 1.2: continue  # too common to tell verses apart
        for i in inv[s]: acc[i] += x * skv[i][1][s]
    if not acc: return None, 0
    i, sc = max(acc.items(), key=lambda t: t[1] / norm[t[0]])
    return i, sc / (norm[i] * nv)

TH = float(sys.argv[1]) if len(sys.argv) > 1 else 0.45
NEAR = 0.25   # a weaker match counts when it sits beside a passage already found
LONE = 0.75   # a single verse on its own must match this well (a king's accession formula, say)

def score(v, i):
    nv = math.sqrt(sum(x * x for x in v.values())) or 1
    return sum(x * skv[i][1].get(s, 0) for s, x in v.items() if idf[s] >= 1.2) / (norm[i] * nv)

chv = [(r, vec(ss)) for r, ss in ch]
first = [best(v) for _, v in chv]
match = [i if sc >= TH else None for i, sc in first]
sc_of = [sc if sc >= TH else 0 for _, sc in first]

# Anchors: matches backed by a neighbor's match in the same place (within a few verses, same book).
def same_area(i, j): return i is not None and j is not None and sk[i][0][0] == sk[j][0][0] and abs(i - j) <= 6
anchor = [m is not None and any(same_area(m, match[k + d]) for d in (-2, -1, 1, 2) if 0 <= k + d < len(match) and chv[k + d][0][0] == chv[k][0][0])
          for k, m in enumerate(match)]
# Fill: an unanchored verse next to an anchor takes the best verse just beyond it, if it matches at all well.
for _ in range(3):
    for k in range(len(chv)):
        if anchor[k]: continue
        for d in (-1, 1, -2, 2):
            j = k + d
            if not (0 <= j < len(chv)) or not anchor[j] or chv[j][0][0] != chv[k][0][0]: continue
            base = match[j] + (-d if d < 0 else d) * (1 if d > 0 else -1) * -1 if False else match[j] + (1 if d > 0 else -1)
            cands = [i for i in range(base - 4, base + 5) if 0 <= i < len(sk) and sk[i][0][0] == sk[match[j]][0][0]]
            if not cands: continue
            i = max(cands, key=lambda i: score(chv[k][1], i))
            if score(chv[k][1], i) >= NEAR:
                match[k], anchor[k] = i, True
                break
keep = [m if (anchor[k] or sc_of[k] >= LONE) else None for k, m in enumerate(match)]
links = [(chv[k][0], keep[k], sc_of[k]) for k in range(len(chv))]

order = {r: k for k, (r, _) in enumerate(sk)}
passages, cur, gap = [], None, 0
for k, (r, i, sc) in enumerate(links):
    if i is None:
        gap += 1
        if cur and gap > 2: passages.append(cur); cur = None
        continue
    if cur and r[0] == cur['ch'][-1][0] and sk[i][0][0] == sk[cur['sk'][-1]][0][0] and -6 <= i - cur['sk'][-1] <= 12 and gap <= 2:
        cur['ch'].append(r); cur['sk'].append(i)
    else:
        if cur: passages.append(cur)
        cur = {'ch': [r], 'sk': [i]}
    gap = 0
if cur: passages.append(cur)

NAMES = {'1-samuel': '1 Samuel', '2-samuel': '2 Samuel', '1-kings': '1 Kings', '2-kings': '2 Kings',
         '1-chronicles': '1 Chronicles', '2-chronicles': '2 Chronicles'}
BOOK_NO = {b: k for k, (b, _) in enumerate(SK + CH)}

def ref(refs):
    a, b = refs[0], refs[-1]
    r = f"{NAMES[a[0]]} {a[1]}:{a[2]}"
    if (a[1], a[2]) == (b[1], b[2]): return r
    return r + (f"–{b[2]}" if a[1] == b[1] else f"–{b[1]}:{b[2]}")

# ---------------------------------------------------------------- split at the BSB's headings, title, trim
_chap = {}
def chapter(slug, c):
    if (slug, c) not in _chap: _chap[(slug, c)] = json.load(open(os.path.join(DATA, f'{slug}-{c:02d}.json')))
    return _chap[(slug, c)]
def heading(r):
    return chapter(r[0], r[1]).get('layout', {}).get(str(r[2]), {}).get('h')
def heading_before(r):
    slug, c, v = r
    while c >= 1:
        L = chapter(slug, c).get('layout', {})
        for vv in range(v, 0, -1):
            h = L.get(str(vv), {}).get('h')
            if h: return h
        c -= 1; v = 300
    return None

chidx = {r: k for k, (r, _) in enumerate(chv)}
pieces = []
for p in passages:
    a, b = chidx[p['ch'][0]], chidx[p['ch'][-1]]
    cur = []
    for k in range(a, b + 1):
        r = chv[k][0]
        if cur and heading(r): pieces.append(cur); cur = []
        cur.append(k)
    if cur: pieces.append(cur)

# Hand-checked corrections, read against the text (each would otherwise be a stray or misplaced match).
DROP = {('1-chronicles', 2, 50),   # a genealogy naming Kiriath-jearim, not 1 Samuel 6:21's story
        ('1-chronicles', 16, 38),  # Obed-edom named in passing
        ('1-chronicles', 26, 8)}   # the same
SK_FIX = {('1-chronicles', 13, 5): ('2-samuel', 6, 1, 2),    # setting out for the ark: 2 Samuel 6:1-2
          ('2-chronicles', 21, 1): ('1-kings', 22, 50, 50),  # Jehoshaphat buried, Jehoram succeeds
          ('2-chronicles', 28, 27): ('2-kings', 16, 20, 20), # Ahaz buried, Hezekiah succeeds
          ('2-chronicles', 29, 1): ('2-kings', 18, 1, 3),    # Hezekiah's accession
          ('2-chronicles', 36, 11): ('2-kings', 24, 18, 19)} # Zedekiah's accession
skidx = {r: k for k, (r, _) in enumerate(sk)}

raw = []
for ks in pieces:
    m = [(k, keep[k]) for k in ks if keep[k] is not None]
    if not m: continue
    if len(m) < 2 and sc_of[m[0][0]] < LONE: continue
    k0, k1 = m[0][0], m[-1][0]
    skis = sorted(i for _, i in m)
    lo, hi = skis[0], skis[-1]
    if sk[lo][0][0] != sk[hi][0][0]: continue  # a piece must stay inside one book of Samuel–Kings
    chr_refs = [chv[k][0] for k in range(k0, k1 + 1)]
    if chr_refs[0] in DROP: continue
    fx = SK_FIX.get(chr_refs[0])
    if fx: lo, hi = skidx[(fx[0], fx[1], fx[2])], skidx[(fx[0], fx[1], fx[3])]
    title = heading(chr_refs[0]) or heading_before(chr_refs[0]) or 'Untitled'
    raw.append({'title': title, 'k': [k0, k1], 'sk': [lo, hi], 'linked': len(m)})

# One event that a heading happened to split (Shishak's raid, Sennacherib's threats) is put back together:
# the same heading, close in Chronicles, and close in Samuel–Kings.
merged = []
for p in raw:
    q = merged[-1] if merged else None
    if q and q['title'] == p['title'] and p['k'][0] - q['k'][1] <= 8 and chv[p['k'][0]][0][0] == chv[q['k'][1]][0][0] \
            and sk[p['sk'][0]][0][0] == sk[q['sk'][1]][0][0] and abs(p['sk'][0] - q['sk'][1]) <= 12:
        q['k'][1] = p['k'][1]; q['sk'] = [min(q['sk'][0], p['sk'][0]), max(q['sk'][1], p['sk'][1])]; q['linked'] += p['linked']
    else:
        merged.append(p)

out, seen = [], {}
for p in merged:
    title = p['title']
    if title in seen:
        seen[title] += 1; title = f"{title} (part {seen[title]})"
    else:
        seen[title] = 1
    out.append({'title': title, 'ch': [chv[k][0] for k in range(p['k'][0], p['k'][1] + 1)],
                'sk': [sk[i][0] for i in range(p['sk'][0], p['sk'][1] + 1)], 'linked': p['linked']})

for k, p in enumerate(out, 1):
    print(f"k{k:<3} {p['title'][:38]:38s} {ref(p['ch']):26s} ↔ {ref(p['sk']):24s} {p['linked']}/{len(p['ch'])}")
print(len(out), 'passages')

# ---------------------------------------------------------------- word by word, in Hebrew
# The Gospels' aligner (pipeline/parallels.py), given Hebrew's own little words. A word counts as the same
# ("word for word") when its consonants match; the same dictionary word in another form or spelling counts
# as adapted (Chronicles often spells fuller: דויד for דוד).
sys.path.insert(0, os.path.dirname(__file__))
import parallels as P
P.FUNCTION_WORDS = {'H853', 'H834', 'H413', 'H5921', 'H3588', 'H3605', 'H4480', 'H854', 'H5973', ''}  # et, asher, to, on, for, all, from, with
P.COMMON = {'H1961', 'H559', 'H935', 'H3212', 'H1980', 'H6213', 'H5414', 'H3947', 'H7200', 'H8085', 'H3045', 'H7725',
            'H6965', 'H3427', 'H3318', 'H5927', 'H3381', 'H7971', 'H1696'}
P.MOVE_SKIP = P.FUNCTION_WORDS | {'H1931', 'H589', 'H595', 'H859', 'H1992', 'H1957', 'H3808', 'H408', 'H2088', 'H3651', 'H518',
                                  'H1961', 'H559', 'H3117', 'H5704', 'H6440', 'H3027'}
import unicodedata
def hnorm(g):
    g = unicodedata.normalize('NFD', g)
    return ''.join(c for c in g if '\u05d0' <= c <= '\u05ea')

def col(refs):
    verses, flat = [], []
    for r in refs:
        d = chapter(r[0], r[1])
        v = next(x for x in d['verses'] if x['v'] == r[2])
        words = v.get('words', [])
        base = len(flat)
        flat += [{'n': hnorm(w['g']), 's': w.get('s', '')} for w in words]
        chunks = [{k: c[k] for k in ('t', 'm', 'g', 'p', 'pre') if k in c and c[k] not in ('', None)} for c in v.get('chunks', []) if not c.get('sup')]
        para = 1 if d.get('layout', {}).get(str(r[2]), {}).get('p') else 0
        verses.append({'b': r[0], 'c': r[1], 'v': r[2], 'o': base, 'p': para, 'words': words, 'chunks': chunks})
    return verses, flat

OUT = os.path.join(DATA, 'parallels-ot')
os.makedirs(OUT, exist_ok=True)
for old in os.listdir(OUT): os.remove(os.path.join(OUT, old))
GROUP = 20
index, groups, summary = [], {}, {}
for k, p in enumerate(out, 1):
    n = f'k{k}'
    cs, fs = {}, {}
    cs['sk'], fs['sk'] = col(p['sk'])
    cs['ch'], fs['ch'] = col(p['ch'])
    al = P.align(fs['sk'], fs['ch'])
    pairs = {'sk|ch': [[a, b, c] for a, (b, c) in sorted(al.items())]}
    refs = {'sk': ref(p['sk']), 'ch': ref(p['ch'])}
    span = {g: [BOOK_NO[rs[0][0]] * 1000 + rs[0][1], rs[0][2], BOOK_NO[rs[-1][0]] * 1000 + rs[-1][1], rs[-1][2]] for g, rs in (('sk', p['sk']), ('ch', p['ch']))}
    g = (k - 1) // GROUP
    f = f'{k:03d}'
    groups.setdefault(g, {})[f] = {'n': n, 'title': p['title'], 'refs': refs, 'cols': cs, 'pairs': pairs}
    index.append({'n': n, 'f': f, 'g': g, 'title': p['title'], 'refs': refs, 'span': span})
    # The shelf graph: for each side as the writer, how many of its words it shares with the other.
    v_ch = sum(1 for _, (_, c) in al.items() if c == 'v'); e_ch = len(al) - v_ch
    summary[n] = {'ch': {'t': len(fs['ch']), 'sk': [v_ch, 0, 0, e_ch]}, 'sk': {'t': len(fs['sk']), 'ch': [v_ch, 0, 0, e_ch]}}
for g, members in groups.items():
    json.dump(members, open(os.path.join(OUT, f'g-{g:02d}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump({'passages': index}, open(os.path.join(OUT, 'index.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(summary, open(os.path.join(OUT, 'summary.json'), 'w'), separators=(',', ':'))
print(len(index), 'passages written to', OUT)
