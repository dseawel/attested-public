"""A short definition for every Greek and Hebrew word, by Strong's number, for the word studies.

Input:  STEPBible's brief lexicons (CC BY 4.0, Tyndale House Cambridge), as the tab-separated text STEPBible publishes
        (https://github.com/STEPBible/STEPBible-Data/tree/master/Lexicons):
          TBESG, whose Greek meanings are Abbott-Smith's Manual Greek Lexicon of the New Testament (1922);
          TBESH, whose Hebrew meanings follow the abridged Brown-Driver-Briggs.
Output: a JSON file for pipeline/wordstudy.py to fold into the word-study files:
          {"d": {"G3056": "a word; a saying, statement, declaration; ...", "H1697": "speech, word, ..."},
           "l": {"H1697": ["דָּבָר", "da.var"], ...}}   (Hebrew headwords and their transliteration; the Greek
                                                            chapter files carry their own lemmas)
Usage:  python3 pipeline/lexicon_defs.py "<TBESG ... .txt>" "<TBESH ... .txt>" out.json

Greek: the senses Abbott-Smith prints in bold, in order (not the headword, nor bold headings such as "Of men's love").
Hebrew: the numbered senses (1), 2), ...), or when there is only one, the senses under it (1a), 1b), ...), leaving out
the verb stems ("(Qal)").
"""
import json, re, sys


def tidy(t):
    t = re.sub(r'<[^>]+>', '', t)
    t = re.sub(r'\s+', ' ', t).strip(' ,;:.')
    return t

LABEL = re.compile(r'\b(?:anarthrous|articular|general|ordinary sense|unmodified|numerals|surnamed|absol|metaph|c\. )|^(?:in the |as |with |of |by |to nouns)', re.I)

def greek(meaning):
    out = []
    # A sense is a bold phrase that opens a numbered sense ("__2. <b>a saying</b>"), or opens the entry's text: only a
    # few words may come before it on its line ("in active sense,"), and no references.
    for m in re.finditer(r'<b>(.*?)</b>', meaning):
        if m.start() == meaning.find('<b>'):
            continue  # the headword
        head = meaning[:m.start()]
        cut = max(head.rfind('__'), head.lower().rfind('<br'))
        marker = head[cut:]
        before = re.sub(r'^(__|<br\s*/?>)', '', marker, flags=re.I)
        # Only the entry's opening sense or a top-level numbered one (__1., __II.), not lettered sub-senses.
        if head.find('__') >= 0 and not re.match(r'^__(?:\d+|[IVX]+)\.', marker):
            continue
        if '<ref' in before or len(tidy(re.sub(r'^(?:\d+|[IVX]+)\.', '', tidy(before)))) > 30:
            continue  # an example phrase inside a sense, not a sense
        t = tidy(m.group(1))
        if not t or not t[0].islower() or re.search(r'[\u0370-\u03ff\u1f00-\u1fff]', t):
            continue  # a heading ("Of men's love") or a Greek phrase
        if LABEL.search(t) or any(t in o for o in out):
            continue  # a grammatical label ("anarthrous", "in general"), or a narrower repeat of a sense already listed
        if t not in out:
            out.append(t)
        if len(out) == 3:
            break
    return '; '.join(out)

def hebrew(meaning):
    lines = [l.strip() for l in re.split(r'<br\s*/?>', meaning, flags=re.I)]
    senses = [(m.group(1), tidy(m.group(2))) for l in lines for m in [re.match(r'^(\d+[a-z]?\d*)\)\s*(.+)$', l)] if m]
    senses = [(k, t) for k, t in senses if t and not t.startswith('(')]
    top = [t for k, t in senses if re.fullmatch(r'\d+', k)]
    if len(top) == 1:
        top += [t for k, t in senses if re.fullmatch(r'1[a-z]', k)]
    out = []
    for t in top:
        said = {x.strip() for o in out for x in o.split(',')}
        if t not in out and not all(x.strip() in said for x in t.split(',')):  # a sub-sense that only repeats
            out.append(t)
    if not out:  # a name: its note ("This name means "gods" ... "God"), first sentence
        note = tidy(re.split(r'<br\s*/?>', meaning, flags=re.I)[0] if meaning.strip().lower().startswith('this') else '')
        return note[:140]
    return '; '.join(out[:4])

defs, heads = {}, {}
for path, lang in ((sys.argv[1], 'G'), (sys.argv[2], 'H')):
    for line in open(path, encoding='utf-8-sig'):
        f = line.rstrip('\n').split('\t')
        if len(f) < 8 or not re.match(rf'^{lang}\d{{4}}', f[0]):
            continue
        key = f'{lang}{int(f[0][1:5])}'
        if lang == 'H' and key not in heads:
            heads[key] = [f[3], f[4]]
        if key in defs:
            continue  # the first entry for a number is its main sense
        if lang == 'G' and f[6][:1].isupper():
            continue  # a name ("Jesus"): its gloss says it; Abbott-Smith's bold lines there are other people's
        d = greek(f[7]) if lang == 'G' else hebrew(f[7])
        if d:
            defs[key] = d
json.dump({'d': defs, 'l': heads}, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f"{sum(k[0] == 'G' for k in defs)} Greek and {sum(k[0] == 'H' for k in defs)} Hebrew definitions")
