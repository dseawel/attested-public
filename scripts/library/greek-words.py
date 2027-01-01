"""Word-by-word Greek for the Apostolic Fathers in Other writings: each Greek word's dictionary form, a short
English meaning, and its grammar, so the reader can show them on hover or tap.

    python3 scripts/library/greek-words.py OPEN_APOSTOLIC_FATHERS_DIR TBESG_JSON

Dictionary forms and grammar: Giuseppe Celano's analysis of the First1KGreek text of Lake (in the Open Apostolic
Fathers repository, raw-gcelano-analysis; CC BY-SA 4.0), lined up with our text word by word. Words it leaves
without a dictionary form get the one the same word has in the New Testament chapters of this app. Meanings:
STEPBible's TBESG lexicon (CC BY 4.0). Adds `g` to each verse: one entry per word of `or`, [lemma, gloss, grammar]
or 0.
"""
import difflib, glob, json, os, re, sys, unicodedata
from collections import Counter, defaultdict

af, tbesg = sys.argv[1:3]
root = os.path.join(os.path.dirname(__file__), '..', '..')
lib = os.path.join(root, 'public', 'data', 'library')

def bare(w):
    w = unicodedata.normalize('NFD', w.lower())
    w = ''.join(c for c in w if not unicodedata.combining(c))
    return re.sub(r'[^α-ω]', '', w.replace('ς', 'σ'))

def clean(w):
    return re.sub(r'[^\w’ʼ\']', '', w).strip('’ʼ\'')

# Meanings, by dictionary form (accents ignored when the exact form isn't found).
GLOSS, GLOSS_BARE = {}, {}
for e in json.load(open(tbesg)).values():
    g = (e.get('gloss') or '').strip()
    for lem in re.split(r',\s*', e.get('lemma') or ''):
        lem = unicodedata.normalize('NFC', lem.strip())
        if lem and g:
            GLOSS.setdefault(lem, g)
            GLOSS_BARE.setdefault(bare(lem), g)
gloss = lambda lem: GLOSS.get(unicodedata.normalize('NFC', lem)) or GLOSS_BARE.get(bare(lem))

# The New Testament's own forms: a fallback dictionary form for words the analysis leaves bare.
NT = defaultdict(Counter)
for f in glob.glob(os.path.join(root, 'public', 'data', '*-[0-9][0-9].json')):
    for v in json.load(open(f)).get('verses', []):
        for w in v.get('words', []):
            if w.get('g') and w.get('l'):
                NT[bare(w['g'])][w['l']] += 1
nt_lemma = lambda w: (NT[bare(w)].most_common(1)[0][0] if NT.get(bare(w)) else None)

# Grammar, from the 9-letter tags (part of speech, person, number, tense, mood, voice, gender, case, degree).
POS = {'n': 'noun', 'v': 'verb', 'a': 'adjective', 'd': 'adverb', 'l': 'article', 'g': 'particle', 'c': 'conjunction',
       'r': 'preposition', 'p': 'pronoun', 'm': 'numeral', 'i': 'interjection', 'e': 'exclamation'}
PER = {'1': '1st person', '2': '2nd person', '3': '3rd person'}
NUM = {'s': 'singular', 'p': 'plural', 'd': 'dual'}
TEN = {'p': 'present', 'i': 'imperfect', 'r': 'perfect', 'l': 'pluperfect', 't': 'future perfect', 'f': 'future', 'a': 'aorist'}
MOOD = {'i': 'indicative', 's': 'subjunctive', 'o': 'optative', 'n': 'infinitive', 'm': 'imperative', 'p': 'participle'}
VOI = {'a': 'active', 'p': 'passive', 'm': 'middle', 'e': 'middle or passive'}
GEN = {'m': 'masculine', 'f': 'feminine', 'n': 'neuter'}
CASE = {'n': 'nominative', 'g': 'genitive', 'd': 'dative', 'a': 'accusative', 'v': 'vocative'}
DEG = {'c': 'comparative', 's': 'superlative'}

def grammar(t):
    t = (t + '---------')[:9]
    pos = POS.get(t[0])
    if not pos:
        return None
    if pos == 'verb':
        if t[4] == 'n':
            return f"verb · {TEN.get(t[3], '')} {VOI.get(t[5], '')} infinitive".replace('  ', ' ')
        if t[4] == 'p':
            return f"verb · {TEN.get(t[3], '')} {VOI.get(t[5], '')} participle, {CASE.get(t[7], '')} {NUM.get(t[2], '')} {GEN.get(t[6], '')}".replace('  ', ' ').strip(', ')
        return f"verb · {TEN.get(t[3], '')} {VOI.get(t[5], '')} {MOOD.get(t[4], '')}, {PER.get(t[1], '')} {NUM.get(t[2], '')}".replace('  ', ' ').strip(', ')
    bits = [CASE.get(t[7]), NUM.get(t[2]), GEN.get(t[6]), DEG.get(t[8])]
    if pos == 'pronoun' and t[1] in PER:
        bits.insert(0, PER[t[1]])
    rest = ' '.join(b for b in bits if b)
    return f'{pos} · {rest}' if rest else pos

def analysis(path):
    """The analysis's words in order: (bare form, lemma or None, tag)."""
    out = []
    for m in re.finditer(r'<t [^>]*o="([^"]*)"[^>]*>\s*<f>([^<]*)</f>(.*?)</t>', open(path).read(), re.S):
        tag, form, body = m.groups()
        if tag.startswith('u') or not bare(form):
            continue
        lems = re.findall(r'<l[12][^>]*>([^<]+)</l[12]>', body)
        out.append((bare(form), lems[0] if lems else None, tag))
    return out

F = lambda n: os.path.join(af, 'raw-gcelano-analysis', f'{n}.1st1K-grc1.xml')
BOOKS = {
    '1-clement': ['tlg1271.tlg001'], '2-clement': ['tlg1271.tlg002'], 'didache': ['tlg1311.tlg001'],
    'ignatius': ['tlg1443.tlg004', 'tlg1443.tlg005', 'tlg1443.tlg006', 'tlg1443.tlg007', 'tlg1443.tlg008', 'tlg1443.tlg009', 'tlg1443.tlg010'],
    'polycarp': ['tlg1622.tlg001'], 'martyrdom-of-polycarp': ['tlg1484.tlg001'], 'hermas': ['tlg1419.tlg001'],
    'diognetus': ['tlg0646.tlg004'], 'barnabas': [],
}
for slug, files in BOOKS.items():
    path = os.path.join(lib, f'{slug}.json')
    d = json.load(open(path))
    ana = [t for f in files if os.path.exists(F(f)) for t in analysis(F(f))]
    # Our words, in order, with where each sits.
    ours = []
    for ci, c in enumerate(d['chapters']):
        for vi, v in enumerate(c['verses']):
            if not v.get('or') or v.get('la') or not isinstance(v['or'], str):
                continue
            for wi, w in enumerate(v['or'].split()):
                ours.append((ci, vi, wi, w))
    sm = difflib.SequenceMatcher(None, [bare(w[3]) for w in ours], [a[0] for a in ana], autojunk=False)
    match = {}
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            match[a + k] = ana[b + k]
    have = total = 0
    G = {}
    for i, (ci, vi, wi, w) in enumerate(ours):
        if not bare(w):
            G.setdefault((ci, vi), []).append(0)
            continue
        total += 1
        lem, tag = (match[i][1], match[i][2]) if i in match else (None, None)
        lem = lem or nt_lemma(w)
        g = gloss(lem) if lem else None
        if lem and g:
            have += 1
        G.setdefault((ci, vi), []).append([lem or '', g or '', grammar(tag) if tag else ''] if (lem or tag) else 0)
    for (ci, vi), g in G.items():
        d['chapters'][ci]['verses'][vi]['g'] = g
    src = {'part': 'Greek words', 'name': 'Dictionary forms and grammar: Giuseppe Celano’s analysis of Lake’s Greek, from the Open Apostolic Fathers; meanings: STEPBible TBESG lexicon (Tyndale House, Cambridge)',
           'url': 'https://github.com/jtauber/apostolic-fathers', 'license': 'CC BY-SA 4.0 and CC BY 4.0', 'licenseUrl': 'https://creativecommons.org/licenses/by-sa/4.0/',
           'changes': 'Lined up with this text word by word; where the analysis gives no dictionary form, the one the same word has in the New Testament.'}
    d['sources'] = [s for s in d['sources'] if s.get('part') != 'Greek words'] + [src]
    json.dump(d, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'{slug}: {have}/{total} words with a meaning ({100 * have // max(total, 1)}%), {len(match)} lined up with the analysis')
