"""Build the Deuterocanon for Other writings from the eBible corpus (github.com/BibleNLP/ebible), whose files hold
one verse per line in the order of metadata/vref.txt.

    python3 scripts/library/build-deutero.py EBIBLE_DIR

English: the World English Bible (public domain); for Greek Esther, Susanna and Bel, where its verses don't line up
with the Greek, the updated Brenton English (public domain). Greek: Brenton's Septuagint text (public domain).
"""
import json, os, sys

src = sys.argv[1]
vref = open(os.path.join(src, 'metadata', 'vref.txt')).read().split('\n')
read = lambda f: open(os.path.join(src, 'corpus', f)).read().split('\n')
WEB, BRE, GRK = read('eng-eng_web.txt'), read('eng-englxxup.txt'), read('grc-grcbrent.txt')
LXX12, ASVB = read('eng-eng_lxx2012.txt'), read('eng-engasvbt.txt')
out = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'data', 'library')

WEB_SRC = {'part': 'English', 'name': 'World English Bible', 'url': 'https://ebible.org/web/', 'license': 'Public domain'}
LXX12_SRC = {'part': 'English', 'name': 'The Song of the Three: the LXX2012 English Septuagint, an update of Brenton', 'url': 'https://ebible.org/eng-lxx2012/', 'license': 'Public domain'}
ASVB_SRC = {'part': 'English', 'name': 'The Psalms of Solomon as given in the eBible corpus (American Standard Version Byzantine Text edition)', 'url': 'https://github.com/BibleNLP/ebible', 'license': 'Public domain', 'note': 'The Greek of the Psalms of Solomon isn’t in the open corpus yet.'}
BRE_SRC = {'part': 'English', 'name': 'Sir Lancelot C. L. Brenton, The Septuagint with Apocrypha (1851), as updated in the eBible corpus', 'url': 'https://ebible.org/eng-Brenton/', 'license': 'Public domain'}
GRK_SRC = {'part': 'Greek', 'name': 'Brenton’s Septuagint, Greek text (1851), from the eBible corpus', 'url': 'https://github.com/BibleNLP/ebible', 'license': 'Public domain', 'changes': 'Joined with the English verse by verse.'}

# slug: (name, full title, [(eBible book, chapter offset or title)], English source)
BOOKS = {
    'tobit': ('Tobit', 'The Book of Tobit', [('TOB', None)], 'web'),
    'judith': ('Judith', 'The Book of Judith', [('JDT', None)], 'web'),
    'greek-esther': ('Esther (Greek)', 'Esther in Greek, with its six additions', [('ESG', None)], 'brenton'),
    'wisdom': ('Wisdom of Solomon', 'The Wisdom of Solomon', [('WIS', None)], 'web'),
    'sirach': ('Sirach', 'The Wisdom of Jesus son of Sirach (Ecclesiasticus)', [('SIR', None)], 'web'),
    'baruch': ('Baruch', 'Baruch, with the Letter of Jeremiah as chapter 6', [('BAR', None), ('LJE', 'The Letter of Jeremiah')], 'web'),
    'greek-daniel': ('Daniel (Greek additions)', 'The Prayer of Azariah and Song of the Three, Susanna, and Bel and the Dragon', [('S3Y', 'The Prayer of Azariah and Song of the Three'), ('SUS', 'Susanna'), ('BEL', 'Bel and the Dragon')], 'brenton'),
    'psalms-of-solomon': ('Psalms of Solomon', 'The Psalms of Solomon', [('PSS', None)], 'asvb'),
    '1-maccabees': ('1 Maccabees', 'The First Book of Maccabees', [('1MA', None)], 'web'),
    '2-maccabees': ('2 Maccabees', 'The Second Book of Maccabees', [('2MA', None)], 'web'),
    '3-maccabees': ('3 Maccabees', 'The Third Book of Maccabees', [('3MA', None)], 'web'),
    '4-maccabees': ('4 Maccabees', 'The Fourth Book of Maccabees', [('4MA', None)], 'web'),
    '1-esdras': ('1 Esdras', 'The First Book of Esdras', [('1ES', None)], 'web'),
    '2-esdras': ('2 Esdras', 'The Second Book of Esdras (4 Ezra)', [('2ES', None)], 'web'),
    'prayer-of-manasseh': ('Prayer of Manasseh', 'The Prayer of Manasseh, King of Judah', [('MAN', None)], 'web'),
    'psalm-151': ('Psalm 151', 'Psalm 151', [('PS2', None)], 'web'),
}

def clean(t):
    t = t.strip()
    return '' if t in ('', '<range>') else t

for slug, (name, full, parts, eng) in BOOKS.items():
    E = {'web': WEB, 'brenton': BRE, 'asvb': ASVB}[eng]
    chapters = {}
    for code, title in parts:
        for i, r in enumerate(vref):
            if not r.startswith(code + ' '):
                continue
            c, v = map(int, r.split(' ')[1].split(':'))
            en, gk = clean((LXX12 if code == 'S3Y' else E)[i]), clean(GRK[i])
            if not en and not gk:
                continue
            # A part with its own title (Susanna, Bel; the Letter of Jeremiah) is a chapter of its own.
            key = (code, c) if title else (code, c)
            ch = chapters.setdefault(key, {'title': title, 'verses': []})
            ch['verses'].append({'v': v, 'en': en or None, 'or': gk or None})
    chs = []
    for n, (key, ch) in enumerate(chapters.items(), 1):
        d = {'n': n, 'verses': [{k: x for k, x in vv.items() if x is not None} for vv in ch['verses']]}
        if ch['title']:
            d['title'] = ch['title']
        chs.append(d)
    has_gk = any('or' in vv for c in chs for vv in c['verses'])
    data = {'slug': slug, 'name': name, 'full': full, 'unit': 'chapter', 'lang': 'gk' if has_gk else None,
            'chapters': chs, 'sources': [{'web': WEB_SRC, 'brenton': BRE_SRC, 'asvb': ASVB_SRC}[eng]] + ([LXX12_SRC] if slug == 'greek-daniel' else []) + ([GRK_SRC] if has_gk else [])}
    json.dump(data, open(os.path.join(out, f'{slug}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    print(slug, len(chs), 'chapters', sum(len(c['verses']) for c in chs), 'verses', 'gk' if has_gk else 'en only')
