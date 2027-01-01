"""Build the Apostolic Fathers for Other writings.

    python3 scripts/library/build-fathers.py PERSEUS_GREEKLIT_DIR OPEN_APOSTOLIC_FATHERS_DIR

English: Kirsopp Lake, The Apostolic Fathers (Loeb, 1912-13), from Perseus (github.com/PerseusDL/canonical-greekLit,
CC BY-SA 4.0); his translation itself is public domain. Greek: the Open Apostolic Fathers
(github.com/jtauber/apostolic-fathers, CC BY-SA 4.0). Lake's footnotes and margin notes are left out.
"""
import html, json, os, re, sys

pgl, oaf = sys.argv[1:3]
out = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'data', 'library')

EN_SRC = {'part': 'English', 'name': 'Kirsopp Lake, The Apostolic Fathers (Loeb Classical Library, 1912–13), digital text from the Perseus Digital Library', 'url': 'https://github.com/PerseusDL/canonical-greekLit', 'license': 'CC BY-SA 4.0', 'licenseUrl': 'https://creativecommons.org/licenses/by-sa/4.0/', 'note': 'Lake’s translation itself is in the public domain.', 'changes': 'Footnotes and margin notes left out; joined with the Greek section by section.'}
GK_SRC = {'part': 'Greek', 'name': 'Open Apostolic Fathers, ed. James Tauber and Seumas Macdonald (2019), a corrected text of Lake (1912)', 'url': 'https://github.com/jtauber/apostolic-fathers', 'license': 'CC BY-SA 4.0', 'licenseUrl': 'https://creativecommons.org/licenses/by-sa/4.0/', 'note': 'Where the Greek is lost (Polycarp 10–14, the end of Hermas), it gives the old Latin translation.', 'changes': 'Joined with the English section by section.'}

def tei(path):
    s = open(path).read()
    s = s[s.index('<body'):]
    s = re.sub(r'<note\b.*?</note>', '', s, flags=re.S)
    s = re.sub(r'<pb\b[^>]*/>', '', s)
    s = re.sub(r'<head>.*?</head>', '', s, flags=re.S)
    return s

def text(frag):
    t = html.unescape(re.sub(r'<[^>]+>', '', frag))
    return re.sub(r'\s+', ' ', t).strip()

def num(n):
    return int(n) if n.isdigit() else 0  # "pref", "praef": the greeting before chapter 1

def sections(frag):
    """(chapter, section, text) for each section div in a stretch of TEI."""
    rows = []
    for cm in re.finditer(r'<div type="textpart" subtype="chapter" n="([^"]+)">(.*?)(?=<div type="textpart" subtype="chapter"|\Z)', frag, re.S):
        c, body = num(cm.group(1)), cm.group(2)
        secs = re.findall(r'<div type="textpart" subtype="section" n="([^"]+)">(.*?)</div>', body, re.S)
        if not secs:
            t = text(body)
            if t:
                rows.append((c, 1, t))
        for i, (sn, sb) in enumerate(secs, 1):
            t = text(sb)
            if t:
                rows.append((c, num(sn) or i, t))
    return rows

def greek(fname):
    d = {}
    for line in open(os.path.join(oaf, 'texts', fname)):
        ref, _, t = line.strip().partition(' ')
        if ref and t and re.fullmatch(r'[\d.]+', ref):  # skip titles ("SB.1") and the Moscow epilogue ("EP.1")
            d[tuple(int(x) for x in ref.split('.'))] = t
    return d

GREEK = re.compile('[\u0370-\u03ff\u1f00-\u1fff]')

def save(slug, name, full, chapters):
    # Where the Greek is lost (Polycarp 10-14, the end of Hermas), the Open Apostolic Fathers give the Latin.
    for c in chapters:
        for v in c['verses']:
            if v.get('or') and not GREEK.search(v['or']):
                v['la'] = 1
    data = {'slug': slug, 'name': name, 'full': full, 'unit': 'chapter', 'lang': 'gk', 'chapters': chapters,
            'sources': [EN_SRC, GK_SRC],
            'dataLicense': 'This file, adapted from the sources above, is shared under CC BY-SA 4.0.'}
    json.dump(data, open(os.path.join(out, f'{slug}.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
    vs = [v for c in chapters for v in c['verses']]
    print(slug, len(chapters), 'chapters', len(vs), 'verses;', sum(1 for v in vs if 'or' not in v), 'without Greek,', sum(1 for v in vs if 'en' not in v), 'without English')

def plain(slug, name, full, eng, gk):
    """A book of chapters and sections: the greeting, if any, opens chapter 1 as verse 0."""
    rows, G = sections(tei(os.path.join(pgl, eng))), greek(gk)
    chs = {}
    for c, s, t in rows:
        key = (c, s) if c else (0, 1)
        v = {'v': 0 if c == 0 else s, 'en': t}
        if key in G:
            v['or'] = G.pop(key)
        chs.setdefault(max(c, 1), []).append(v)
    for (c, s), t in G.items():  # Greek with no English: keep it, in its place
        chs.setdefault(max(c, 1), []).append({'v': 0 if c == 0 else s, 'or': t})
    chapters = [{'n': c, 'verses': sorted(vs, key=lambda x: x['v'])} for c, vs in sorted(chs.items())]
    save(slug, name, full, chapters)

def labelled(slug, name, full, parts):
    """A book in parts (Ignatius's letters, Hermas's visions, mandates and parables): one part per chapter, its
    sections numbered in order, each labelled with its chapter.section."""
    chapters = []
    for n, (title, frag, G, pre) in enumerate(parts, 1):
        verses = []
        for c, s, t in sections(frag):
            key = pre + ((c, s) if c else (0, 1))
            v = {'v': len(verses) + 1, 'label': f'{c}.{s}' if c else '', 'en': t}
            if key in G:
                v['or'] = G[key]
            verses.append(v)
        chapters.append({'n': n, 'title': title, 'verses': verses})
    save(slug, name, full, chapters)

D = lambda w: f'data/{w.split(".")[0]}/{w.split(".")[1]}/{w}.perseus-eng1.xml'
plain('1-clement', '1 Clement', 'The First Epistle of Clement to the Corinthians', D('tlg1271.tlg001'), '001-i_clement.txt')
plain('2-clement', '2 Clement', 'The so-called Second Epistle of Clement', D('tlg1271.tlg002'), '002-ii_clement.txt')
plain('polycarp', 'Polycarp to the Philippians', 'The Epistle of Polycarp to the Philippians', D('tlg1622.tlg001'), '010-polycarp-philippians.txt')
plain('martyrdom-of-polycarp', 'Martyrdom of Polycarp', 'The Martyrdom of Polycarp', D('tlg1484.tlg001'), '014-martyrdom.txt')
plain('barnabas', 'Epistle of Barnabas', 'The Epistle of Barnabas', D('tlg1216.tlg001'), '012-barnabas.txt')
plain('diognetus', 'Epistle to Diognetus', 'The Epistle to Diognetus', D('tlg0646.tlg004'), '015-diognetus.txt')

# Ignatius: seven letters, in Lake's order, which is also the Open Apostolic Fathers'.
ig = tei(os.path.join(pgl, D('tlg1443.tlg001')))
letters = re.split(r'<div type="textpart" subtype="epistle" n="\d+">', ig)[1:]
NAMES = ['To the Ephesians', 'To the Magnesians', 'To the Trallians', 'To the Romans', 'To the Philadelphians', 'To the Smyrnaeans', 'To Polycarp']
FILES = ['003-ignatius-ephesians', '004-ignatius-magnesians', '005-ignatius-trallians', '006-ignatius-romans', '007-ignatius-philadelphians', '008-ignatius-smyrnaeans', '009-ignatius-polycarp']
labelled('ignatius', 'Letters of Ignatius', 'The Letters of Ignatius of Antioch', [(NAMES[i], letters[i], greek(FILES[i] + '.txt'), ()) for i in range(7)])

# Hermas: 27 parts (5 Visions, 12 Mandates, 10 Parables), numbered 1-27 in both texts.
hs = tei(os.path.join(pgl, D('tlg1419.tlg001')))
raw = open(os.path.join(pgl, D('tlg1419.tlg001'))).read()
heads = re.findall(r'subtype="book" n="(\d+)">\s*<head>([^<]*)</head>', raw)
books = re.split(r'<div type="textpart" subtype="book" n="\d+">', hs)[1:]
G = greek('013-shepherd.txt')
title = lambda i: (f'Vision {i}' if i <= 5 else f'Mandate {i - 5}' if i <= 17 else f'Parable {i - 17}')
labelled('hermas', 'Shepherd of Hermas', 'The Shepherd of Hermas', [(title(i + 1), books[i], G, (i + 1,)) for i in range(len(books))])
