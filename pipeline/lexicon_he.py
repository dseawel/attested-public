"""A short English meaning for every Hebrew (and Aramaic) word in the Old Testament, by Strong's number.

Input:  STEPBible's TBESH lexicon (Translators Brief lexicon of Extended Strongs for Hebrew, CC BY 4.0, Tyndale House
        Cambridge; its glosses follow the abridged BDB), as the tab-separated text STEPBible publishes:
        https://github.com/STEPBible/STEPBible-Data/tree/master/Lexicons
Output: public/data/lexicon-he.json  ->  {"7225": "beginning", ...}
Usage:  python3 pipeline/lexicon_he.py "<TBESH ... .txt>"
"""
import glob, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
used = set()
for path in glob.glob(str(ROOT / 'public/data/*-[0-9][0-9].json')) + glob.glob(str(ROOT / 'public/data/*-[0-9][0-9][0-9].json')):
    for v in json.load(open(path))['verses']:
        for w in v.get('words', []):
            s = w.get('s') or ''
            if s.startswith('H'):
                n = re.sub(r'\D', '', s)
                if n: used.add(int(n))

lex = {}
for line in open(sys.argv[1], encoding='utf-8-sig'):
    f = line.rstrip('\n').split('\t')
    if len(f) < 7 or not re.match(r'^H\d{4}', f[0]):
        continue
    n = int(re.sub(r'\D', '', f[0][:5]))
    gloss = f[6].strip()
    if ': ' in gloss:  # "first: beginning" -> the sense, "beginning"
        gloss = gloss.split(': ', 1)[1]
    if n in used and gloss and n not in lex:  # the first sense listed is the main one
        lex[n] = gloss
out = ROOT / 'public/data/lexicon-he.json'
out.write_text(json.dumps({str(k): lex[k] for k in sorted(lex)}, ensure_ascii=False, separators=(',', ':')))
print(f'{len(lex)} of {len(used)} Hebrew words have a gloss; {out.stat().st_size // 1024} KB')
