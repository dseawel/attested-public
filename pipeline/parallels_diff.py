"""What a change to the Parallels matcher changed: run it before and after, and read the difference.

    cp -r public/data/parallels /tmp/par-before          # before changing the matcher
    python3 pipeline/parallels.py                         # after changing it
    python3 pipeline/parallels_diff.py /tmp/par-before    # what moved

Prints the totals by kind (v the same form, e reshaped, w another word for the same thing), then every passage that
gained or lost matches, with the words, so a rule that helps one passage and hurts another shows up at once.
A matcher change is good when it gains what it was meant to and loses nothing it shouldn't.
"""
import glob, json, os, sys
from collections import Counter

APP = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load(folder):
    out = {}
    for f in sorted(glob.glob(os.path.join(folder, 'g-*.json'))):
        for fid, p in json.load(open(f, encoding='utf-8')).items():
            words = {b: [w for v in vs for w in v['words']] for b, vs in p['cols'].items()}
            for pair, ms in p['pairs'].items():
                a, b = pair.split('|')
                for ai, bi, cls, *_ in ms:
                    out[(p['title'], pair, ai, bi)] = (cls, words[a][ai], words[b][bi])
    return out


def main():
    before = load(sys.argv[1])
    after = load(sys.argv[2] if len(sys.argv) > 2 else os.path.join(APP, 'public', 'data', 'parallels'))
    count = lambda d: Counter(c for c, _, _ in d.values())
    cb, ca = count(before), count(after)
    print('Matches by kind:  ' + '   '.join(f"{k} {cb[k]} → {ca[k]} ({ca[k] - cb[k]:+d})" for k in 'vew'))
    gained = sorted(set(after) - set(before))
    lost = sorted(set(before) - set(after))
    changed = sorted(k for k in set(after) & set(before) if after[k][0] != before[k][0])
    print(f'{len(gained)} gained, {len(lost)} lost, {len(changed)} changed kind\n')
    by = {}
    for tag, keys, src in (('+', gained, after), ('-', lost, before), ('~', changed, after)):
        for k in keys:
            by.setdefault(k[0], []).append((tag, k[1], src[k]))
    for title in sorted(by, key=lambda t: -len(by[t])):
        print(title)
        for tag, pair, (cls, wa, wb) in by[title]:
            a, b = pair.split('|')
            print(f"  {tag} {cls} {a} {wa['g']} \"{wa.get('e', '')}\"  =  {b} {wb['g']} \"{wb.get('e', '')}\"")


if __name__ == '__main__':
    main()
