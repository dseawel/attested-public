"""Preview builds only: bundle the chapter files five to a file, for hosts that cap the number of files.

  VITE_PREVIEW=1 npm run build && python3 scripts/preview-bundle.py dist/data dist/data/bundle

Writes <out>/<book>-<n>.json, where n = (chapter - 1) // 5, as { chapter: chapterData }: every New Testament
chapter, and of the Old Testament only the chapters in PREVIEW_OT (keep in step with src/data/books.js).
useData.js's load() reads these when VITE_PREVIEW is set. Delete the single chapter files from the upload after.
"""
import json
import os
import re
import sys

NT = ['matthew', 'mark', 'luke', 'john', 'acts', 'romans', '1-corinthians', '2-corinthians', 'galatians', 'ephesians',
      'philippians', 'colossians', '1-thessalonians', '2-thessalonians', '1-timothy', '2-timothy', 'titus', 'philemon',
      'hebrews', 'james', '1-peter', '2-peter', '1-john', '2-john', '3-john', 'jude', 'revelation']
PREVIEW_OT = {'genesis': list(range(1, 51)), 'exodus': list(range(1, 41)), 'leviticus': list(range(1, 28)),
              'numbers': list(range(1, 37)), 'deuteronomy': list(range(1, 35)), 'joshua': list(range(1, 25)),
              '1-samuel': [17, 31],
              '2-samuel': [1, 21, 24], '1-chronicles': [10, 20, 21]}


def main(src, out):
    os.makedirs(out, exist_ok=True)
    groups = {}
    for f in os.listdir(src):
        m = re.match(r'^([a-z0-9-]+)-(\d+)\.json$', f)
        if not m:
            continue
        slug, c = m[1], int(m[2])
        if slug not in NT and c not in PREVIEW_OT.get(slug, []):
            continue
        with open(os.path.join(src, f), encoding='utf-8') as fh:
            groups.setdefault(f'{slug}-{(c - 1) // 5}', {})[c] = json.load(fh)
    for k, d in groups.items():
        with open(os.path.join(out, f'{k}.json'), 'w', encoding='utf-8') as fh:
            json.dump(d, fh, ensure_ascii=False, separators=(',', ':'))
    print(len(groups), 'bundles in', out)


if __name__ == '__main__':
    main(*sys.argv[1:3])
