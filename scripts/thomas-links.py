"""Words the Gospel of Thomas and its Gospel parallels share in meaning, beyond the same English word.

    pip install wn && python -c "import wn; wn.download('oewn:2024')"     (Open English WordNet, CC BY 4.0)
    python scripts/thomas-links.py

The app already marks a word both texts have in English (Mattison's Thomas, the BSB Gospels). This adds two kinds of
link, written to public/data/thomas-links.json as { saying: { "mark 4:3-9": [[thomas word, gospel word, kind]] } }:

  g  the same Greek word: Thomas's Coptic borrows it (ϩⲉⲣⲙⲏⲛⲉⲓⲁ, ἑρμηνεία), and the Gospel's Greek has it under the
     BSB's English. Independent of how either translator put it, so marked like a shared word.
  p  close in meaning: a word near a shared word (within NEAR words) on each side, where the Coptic word behind
     Thomas's English has the Gospel's word among its dictionary senses (ϩⲓⲏ "road, way, path": roadside / path), or
     the two English words share one of their commonest WordNet senses (discover / find). Marked as a partial match.

Words are keyed as the app keys them (src/lib/thomasMatch.js keyOf), so the app can mark them in the text.
"""
import json, os, re, unicodedata

import wn

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
DATA = os.path.join(ROOT, 'public', 'data')
NEAR = 6      # how far from a shared word a partial match may sit, in words, on each side
SENSES = 2    # how many of each word's commonest WordNet senses count

# keyOf, as in src/lib/thomasMatch.js
LITTLE = set(('a an the and or but of to in on at for with by from into as is are was were be been being am i me my '
              'you your he him his she her it its we us our they them their this that these those who whom which what when where why '
              'how not no so than then there here also do does did will would shall should can could may might must have has had '
              'said say says if because one all any some just even only very more most out up down over under again let '
              'jesus disciples to them don’t won’t can’t isn’t it’s they’re you’re i’m he’s that’s there’s what’s who’s '
              'go goes went come comes came get gets got make makes made see saw seen like').split())


def stem(w):
    w = re.sub(r"[’']s$", '', w.lower())
    for s in ('ing', 'ed', 'es', 's'):
        if len(w) > 4 and w.endswith(s):
            return w[:-len(s)]
    return w


def key_of(w):
    return None if w.lower() in LITTLE or len(w) < 3 else stem(w)


def tokens(text):
    return re.findall(r"[A-Za-z’']+", text)


def verse_text(v):
    t = ' '.join(f"{c.get('pre', '')}{c['t']}{c.get('p', '')}" for c in v.get('chunks', []))
    return re.sub(r"\s+([,.;:?!’”])", r'\1', t)


# Coptic letters to Greek, for the words Coptic borrowed (a leading ϩ is the Greek rough breathing).
COP = dict(zip('ⲁⲃⲅⲇⲉⲍⲏⲑⲓⲕⲗⲙⲛⲝⲟⲡⲣⲥⲧⲩⲫⲭⲯⲱ', 'αβγδεζηθικλμνξοπρστυφχψω'))


def plain_greek(s):
    s = ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if not unicodedata.combining(c))
    return s.replace('ς', 'σ')


def cop_to_greek(s):
    s = s.lstrip('ϩ')
    return ''.join(COP.get(c, '') for c in s)


def same_greek(a, b):
    if not a or not b:
        return False
    if a == b:
        return True
    n = 6 if min(len(a), len(b)) >= 7 else 5
    return len(a) >= n and len(b) >= n and a[:n] == b[:n]


EN = wn.Wordnet('oewn:2024')
_lem = {}


def senses(word):
    w = word.lower()
    if w not in _lem:
        out = set()
        for form in {w, stem(w)}:
            for ss in EN.synsets(form)[:SENSES]:
                out.add(ss.id)
        _lem[w] = out
    return _lem[w]


# Words too general to show a link by meaning alone.
VAGUE = set('man men person people thing things anything something upon became become becomes getting gett light fall '
            'take took taken give gave place put set way part kind time times'.split())


def close(a, b):
    return bool(senses(a) & senses(b))


def main():
    th = json.load(open(os.path.join(DATA, 'library', 'gospel-of-thomas.json')))
    chapters = {}
    out = {}
    for c in th['chapters']:
        for v in c['verses']:
            if not v.get('par'):
                continue
            ttoks = tokens(v['en'])
            tkeys = [key_of(w) for w in ttoks]
            loans = [p for t in (v.get('or') or []) for p in (t.get('p') or []) if len(p) > 3 and p[3] == 'g' and p[1] in ('N', 'V', 'ADJ', 'ADV')]
            per = {}
            for b, ch, v1, v2 in v['par']:
                f = f'{b}-{ch:02d}.json'
                if f not in chapters:
                    chapters[f] = json.load(open(os.path.join(DATA, f)))
                verses = [x for x in chapters[f]['verses'] if v1 <= x['v'] <= v2]
                gtext = ' '.join(verse_text(x) for x in verses)
                gtoks = tokens(gtext)
                gkeys = [key_of(w) for w in gtoks]
                shared = {k for k in tkeys if k} & {k for k in gkeys if k}
                links = []
                used_t, used_g = set(), set()
                # g: the same Greek word under both
                gwords = [w for x in verses for w in x.get('words', [])]
                for lem, _, gl, _g in loans:
                    gk = cop_to_greek(lem)
                    sense_keys = {stem(s) for s in re.findall(r'[A-Za-z]+', gl.split('…')[0].split(';')[0]) if key_of(s)}
                    tk = next((k for k in tkeys if k and k in sense_keys and k not in shared), None)
                    if not tk:
                        continue
                    for w in gwords:
                        if same_greek(gk, plain_greek(w.get('l') or w.get('g', ''))):
                            gks = [key_of(x) for x in tokens(w.get('e', ''))]
                            gk2 = next((k for k in gks if k and k not in shared and k not in VAGUE and not k.startswith('anyth')), None)
                            if gk2 and gk2 != tk and (tk, gk2) not in used_t:
                                links.append([tk, gk2, 'g'])
                                used_t.add((tk, gk2)); used_g.add(gk2)
                                break
                # p: close in meaning, beside a shared word on both sides
                def near(keys):
                    at = [i for i, k in enumerate(keys) if k in shared]
                    return {i for i, k in enumerate(keys) if k and k not in shared and any(abs(i - j) <= NEAR for j in at)}
                tn, gn = near(tkeys), near(gkeys)
                # The Coptic behind each of Thomas's English words: the content words whose senses include it.
                def coptic_senses(word):
                    k = stem(word)
                    out = set()
                    for t in (v.get('or') or []):
                        for p in (t.get('p') or []):
                            if p[1] not in ('N', 'V', 'VSTAT', 'ADJ', 'ADV', 'VIMP') or not p[2]:
                                continue
                            first2 = ';'.join(p[2].replace('…', '').split(';')[:2])
                            ks = {stem(x) for x in re.findall(r'[A-Za-z]+', first2) if key_of(x) and x.lower() not in VAGUE}
                            # (a compound counts by its first part: roadside, road)
                            if k in ks or any(len(x) >= 4 and k.startswith(x) for x in ks) or (senses(word) & set().union(*(senses(x) for x in re.findall(r'[A-Za-z]+', p[2].split(';')[0])))):
                                out |= ks
                    return out
                for i in sorted(tn):
                    for j in sorted(gn):
                        a, b2 = ttoks[i], gtoks[j]
                        if tkeys[i] == gkeys[j] or gkeys[j] in used_g or b2.lower() in VAGUE or a.lower() in VAGUE:
                            continue
                        if stem(b2) in coptic_senses(a) or close(a, b2):
                            links.append([tkeys[i], gkeys[j], 'p'])
                            used_g.add(gkeys[j])
                            break
                if links:
                    per[f'{b} {ch}:{v1}-{v2}'] = links
            if per:
                out[str(v['v'])] = per
    path = os.path.join(DATA, 'thomas-links.json')
    json.dump(out, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
    n = sum(len(x) for p in out.values() for x in p.values())
    print(f'{len(out)} sayings, {n} links -> {path}')


main()
