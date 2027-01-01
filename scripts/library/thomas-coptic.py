#!/usr/bin/env python3
"""Build public/data/library/thomas-coptic.json: the Coptic of the Gospel of Thomas, saying by saying, word by word.

Text: Coptic Scriptorium, thomas.gospel (Nag Hammadi Codex II, ed. Paul C. Dilley), CC-BY 4.0.
Glosses: Coptic Dictionary Online / KELLIA Comprehensive Coptic Lexicon v1.2, CC BY-SA 4.0. Only the entries the text
uses are copied, so the output carries CC BY-SA 4.0.

Usage: thomas-coptic.py CORPUS_TT LEXICON_XML OUT_JSON
Each saying is a list of word groups (the bound groups Coptic writes as one word). A group has its text and its parts:
[lemma, part of speech, English gloss or '', 'g' for a Greek loanword]. Text the editor supplied in a damaged place
comes in [brackets]; a gap the editor could not fill is […]."""
import re, sys, json
import xml.etree.ElementTree as ET

tt, lex, out = sys.argv[1:4]

# English senses by lemma spelling, with the dictionary's part of speech, so a homonym can be told apart.
NS = {'t': 'http://www.tei-c.org/ns/1.0'}
root = ET.parse(lex).getroot()
senses = {}
for e in root.iter('{http://www.tei-c.org/ns/1.0}entry'):
    f = e.find("t:form[@type='lemma']/t:orth", NS)
    if f is None or not f.text: continue
    key = f.text.strip().rstrip('-=⸗').strip()
    pos = e.find("t:form[@type='lemma']//t:pos", NS)
    if pos is None: pos = e.find('t:gramGrp/t:pos', NS)
    ens = [q.text.strip() for q in e.iterfind('.//t:sense/t:cit/t:quote', NS) if q.get('{http://www.w3.org/XML/1998/namespace}lang') == 'en' and q.text]
    if not ens: continue
    g = '; '.join(dict.fromkeys(ens))
    senses.setdefault(key, []).append(((pos.text if pos is not None else '') or '', g if len(g) < 90 else g[:87].rsplit(';', 1)[0] + '…'))

# Scriptorium's parts of speech, as the dictionary names them.
WANT = {'N': ('Subst.', 'Adj.'), 'V': ('Vb.',), 'VBD': ('Vb.',), 'VSTAT': ('Vb.',), 'VIMP': ('Vb.',), 'ADV': ('Adv.',),
        'PREP': ('Präp.',), 'CONJ': ('Konj.', 'Partikel'), 'NUM': ('Zahlwort',), 'PTC': ('Partikel',), 'IMOD': ('Adv.', 'Partikel')}
# The grammar words: what they do, in a few words (the dictionary's entries for them are about other homonyms).
GRAM = {'COP': 'is (copula)', 'FUT': 'will (future)', 'CREL': 'who, which (relative)', 'APST': 'did (past)',
        'CCIRC': 'as, while (circumstantial)', 'NEG': 'not', 'CFOC': '(focus marker)', 'EXIST': 'there is',
        'ACONJ': 'and (conjunctive)', 'ACONJ_PPERS': 'and (conjunctive)', 'PDEM': 'this, that', 'PINT': 'who? what?',
        'ACOND': 'if', 'ACOND_PPERS': 'if', 'ANEGPST': 'did not', 'CPRET': 'was (past)', 'ANEGAOR': 'does not',
        'AJUS': 'let (jussive)', 'ACAUS': 'cause to', 'ANEGOPT': 'will not', 'AAOR': 'does (habitual)',
        'APREC': 'after', 'ALIM': 'until', 'ANEGJUS': 'let … not', 'NPROP': '(name)', 'PUNCT': '', 'ANY': '', 'UNKNOWN': ''}
ART = {'ⲡ': 'the', 'ⲟⲩ': 'a', 'ϩⲉⲛ': 'some', 'ⲡⲉ': 'the', 'ⲡⲓ': 'this, the'}
PRON = {'ⲁⲛⲟⲕ': 'I, me', 'ⲛⲧⲟⲕ': 'you', 'ⲛⲧⲟ': 'you (f.)', 'ⲛⲧⲟϥ': 'he, him, it', 'ⲛⲧⲟⲥ': 'she, her, it',
        'ⲁⲛⲟⲛ': 'we, us', 'ⲛⲧⲱⲧⲛ': 'you (pl.)', 'ⲛⲧⲟⲟⲩ': 'they, them', 'ⲡⲁ': 'my', 'ⲡⲉⲕ': 'your', 'ⲡⲉϥ': 'his, its'}
# A few words the dictionary has no entry for (mostly Greek verbs made Coptic with ⲣ-, "do"), glossed for this app.
EXTRA = {'ⲧⲏⲣϥ': 'all, the All', 'ϩⲏⲏⲧⲉ': 'look, behold', 'ϣⲟⲙⲧ': 'three', 'ⲥⲁϣϥ': 'seven', 'ⲣⲛⲏⲥⲧⲉⲩⲉ': 'fast',
         'ⲣⲡⲁⲣⲁⲅⲉ': 'pass by', 'ⲣⲙⲁⲑⲏⲧⲏⲥ': 'be a disciple', 'ϩⲟⲙⲧ': 'copper; coin', 'ⲣⲡⲁⲣⲁⲓⲧⲉⲓ': 'refuse',
         'ϭⲉⲗⲙⲁⲓ': 'farmer', 'ϯⲉⲗⲉⲏⲙⲟⲥⲩⲛⲏ': 'give alms', 'ϫⲓⲉⲣⲱⲧⲉ': 'nurse, drink milk', 'ⲧⲥⲉⲃⲟ': 'teach',
         'ⲧⲉⲗⲟ': 'mount, ride', 'ⲣⲱⲫⲉⲗⲉⲓ': 'benefit', 'ⲣⲉϥⲡⲱϣⲉ': 'divider', 'ⲣⲡⲉⲓⲣⲁⲍⲉ': 'tempt, test',
         'ⲣⲣⲣⲟ': 'reign, be king', 'ⲣϣⲡⲏⲣⲉ': 'be amazed', 'ⲣⲡⲁⲣⲁⲧⲏⲣⲉⲓ': 'watch closely'}
def gloss_of(lem, pos):
    if lem.replace('\u0304', '').replace('\u0305', '') in EXTRA: return EXTRA[lem.replace('\u0304', '').replace('\u0305', '')]
    if pos in GRAM: return GRAM[pos]
    if pos == 'ART': return ART.get(lem, 'the (article)')
    if pos in ('PPERS', 'PPERO', 'PPERI'): return PRON.get(lem, 'pronoun')
    if pos == 'PPOS': return PRON.get(lem, 'possessive')
    cands = senses.get(lem, [])
    want = WANT.get(pos, ())
    for p, g in cands:
        if any(p.startswith(w) for w in want): return g
    return cands[0][1] if cands and not want else (cands[0][1] if cands else '')

sayings = {}
cur = None
group = None          # the word group being read
supplied = 0          # inside supplied text
stack = []
for line in open(tt, encoding='utf-8'):
    s = line.strip()
    if not s: continue
    m = re.match(r'<(\w+)\b(.*?)>$', s)
    if s.startswith('</'):
        tag = s[2:-1]
        if stack and stack[-1] == tag: stack.pop()
        if tag == 'norm_group' and group is not None and cur is not None:
            sayings[cur].append(group); group = None
        if tag == 'supplied_reason': supplied -= 1
        continue
    if m:
        tag, attrs = m.group(1), m.group(2)
        a = dict(re.findall(r'(\w+)="([^"]*)"', attrs))
        stack.append(tag)
        if tag == 'chapter_n':
            v = a['chapter_n']; cur = int(v) if v.isdigit() else v; sayings.setdefault(cur, [])
        elif tag == 'norm_group':
            group = {'t': '', 'p': []}
        elif tag == 'norm' and group is not None:
            lem = a.get('lemma', '')
            group['p'].append([lem, a.get('pos', ''), gloss_of(lem, a.get('pos', ''))])
            group['_norm'] = group.get('_norm', '') + a.get('norm', '')
            if supplied: group['s'] = 1
        elif tag == 'lang' and group is not None and a.get('lang') == 'Greek':
            group['p'][-1].append('g') if group['p'] and len(group['p'][-1]) == 3 else None
        elif tag == 'supplied_reason':
            supplied += 1
        elif tag == 'gap_reason' and cur is not None:
            sayings[cur].append({'t': '[…]', 'p': [], 'gap': 1})
        continue

result = {}
for n, groups in sayings.items():
    words = []
    for g in groups:
        if g.get('gap'):
            words.append({'t': '[…]'}); continue
        t = g.pop('_norm', '')
        w = {'t': f'[{t}]' if g.get('s') else t, 'p': g['p']}
        words.append(w)
    result[n] = words

data = {
    'about': 'The Coptic text of the Gospel of Thomas, saying by saying. Each word group has its parts: lemma, part of speech, English gloss, and "g" for a Greek loanword. [brackets] mark text an editor supplied where the papyrus is damaged; […] a gap.',
    'text': 'Coptic Scriptorium, Gospel of Thomas (Nag Hammadi Codex II, 2), edition and annotation by Paul C. Dilley with Caroline T. Schroeder, Lydia Bremer-McCollum and Amir Zeldes. CC-BY 4.0.',
    'glosses': 'Coptic Dictionary Online (KELLIA), Comprehensive Coptic Lexicon v1.2, CC BY-SA 4.0; grammar words and a few others glossed for this app.',
    'license': 'CC BY-SA 4.0',
    'sayings': {str(k): v for k, v in result.items()},
}
json.dump(data, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
have = sum(1 for w in sum(result.values(), []) for p in w.get('p', []) if p[2])
tot = sum(len(w.get('p', [])) for w in sum(result.values(), []))
print(f'{len(result)} sayings, {tot} parts, {have} glossed ({100*have//max(tot,1)}%)')
