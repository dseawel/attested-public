"""Parallels, whole-book scrolls: each book's full text, light enough to load at once (the original words with
their glosses, and the BSB English chunks that point at them), so the desk can show every verse, not only the
ones that have parallels. Which words match still comes from the passage files.

Writes public/data/parallels/book-mk.json, book-mt.json, book-lk.json (Greek) and
public/data/parallels-ot/book-sk.json (1 Samuel to 2 Kings) and book-ch.json (1–2 Chronicles) (Hebrew):
  [{ c, v, w: [[word, gloss], ...], ch: [chunk, ...] }, ...]   (chunks as in the chapter files)
For Samuel–Kings and Chronicles, `c` carries the book the way the passage spans do: book index × 1000 + chapter
(1 Samuel 0, 2 Samuel 1, 1 Kings 2, 2 Kings 3, 1 Chronicles 4, 2 Chronicles 5).
"""
import json, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'data')
KEEP = ('t', 'm', 'g', 'p', 'pre')
GOSPELS = {'mk': [('mark', 16, 0)], 'mt': [('matthew', 28, 0)], 'lk': [('luke', 24, 0)]}
OT = {'sk': [('1-samuel', 31, 0), ('2-samuel', 24, 1), ('1-kings', 22, 2), ('2-kings', 25, 3)],
      'ch': [('1-chronicles', 29, 4), ('2-chronicles', 36, 5)]}


def book(parts):
    out = []
    for slug, n, code in parts:
        for c in range(1, n + 1):
            ch = json.load(open(os.path.join(ROOT, f'{slug}-{c:02d}.json')))
            for v in ch['verses']:
                if not v.get('words'): continue
                out.append({
                    'c': code * 1000 + c, 'v': int(v['v']),
                    'w': [[w['g'], w.get('e', '')] for w in v['words']],
                    'ch': [{k: x[k] for k in KEEP if k in x} for x in v.get('chunks', [])],
                })
    return out


for folder, sets in (('parallels', GOSPELS), ('parallels-ot', OT)):
    for g, parts in sets.items():
        path = os.path.join(ROOT, folder, f'book-{g}.json')
        out = book(parts)
        json.dump(out, open(path, 'w'), ensure_ascii=False, separators=(',', ':'))
        print(g, len(out), 'verses', os.path.getsize(path) // 1024, 'KB')
