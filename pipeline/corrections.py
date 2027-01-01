"""Hand corrections to the Parallels word matches.

The corrections live in pipeline/parallels-corrections.txt, written in the shorthand described in
docs/parallels-tuning.md. Each one does two jobs:
  1. it overrides the matcher for that spot, so the site shows the corrected highlighting, and
  2. it is a test: `python3 pipeline/parallels.py --check` reports how many corrections the matcher
     already gets right on its own. Improving the matcher means raising that number without
     changing passages nobody asked to change.

A phrase is named by Gospel, verse and quoted words, e.g.  Mk 1:10 "the Spirit". The quote is
matched against the BSB English of that verse (case and punctuation ignored), or against the Greek
if it is written in Greek. A trailing #2 picks the second place the words occur in the verse.
"""
import os, re, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
FILE = os.path.join(HERE, "parallels-corrections.txt")

BOOK = {"mk": "mk", "mark": "mk", "mt": "mt", "matt": "mt", "mat": "mt", "matthew": "mt", "lk": "lk", "luke": "lk"}
ORDER = ("mk", "mt", "lk")  # the order pair keys use: "mk|mt", "mk|lk", "mt|lk"
PHRASE = r'(\w+)\s+(\d+):(\d+)\s+"([^"]+)"(?:\s*#(\d+))?'
REF = r'(\w+)\s+(\d+):(\d+)(?:\s*[-–]\s*(?:(\d+):)?(\d+))?'


class CorrectionError(Exception):
    pass


def _book(s, line_no):
    b = BOOK.get(s.lower())
    if not b:
        raise CorrectionError(f"line {line_no}: unknown Gospel '{s}' (use Mt, Mk or Lk)")
    return b


def _phrase(m, line_no):
    return {"b": _book(m[0], line_no), "c": int(m[1]), "v": int(m[2]), "q": m[3], "nth": int(m[4] or 1)}


def parse(path=FILE):
    """Read the corrections file. Returns a list of rules, each with its line number and reason."""
    if not os.path.exists(path):
        return []
    rules = []
    for no, raw in enumerate(open(path, encoding="utf-8"), 1):
        line = raw.strip().replace("“", '"').replace("”", '"')
        if not line or line.startswith("#") or line.startswith("?"):
            continue  # headings, blank lines and open questions don't change the build
        if line.startswith("//"):
            if rules:
                rules[-1]["why"] = (rules[-1].get("why", "") + " " + line[2:].strip()).strip()
            continue
        line, _, why = line.partition("//")
        line = line.strip()
        rule = {"line": no, "text": line}
        if why.strip():
            rule["why"] = why.strip()
        m = re.fullmatch(r"ok\s+" + REF, line, re.I)
        if m:
            b = _book(m[1], no)
            c1, v1 = int(m[2]), int(m[3])
            c2 = int(m[4]) if m[4] else c1
            v2 = int(m[5]) if m[5] else v1
            rules.append({**rule, "op": "ok", "b": b, "from": (c1, v1), "to": (c2, v2)}); continue
        m = re.fullmatch(r"-\s*" + PHRASE, line)
        if m:
            rules.append({**rule, "op": "-", "a": _phrase(m.groups(), no)}); continue
        m = re.fullmatch(PHRASE + r"\s*([=x])\s*" + PHRASE, line)
        if m:
            g = m.groups()
            a, op, b = _phrase(g[:5], no), g[5], _phrase(g[6:], no)
            if a["b"] == b["b"]:
                raise CorrectionError(f"line {no}: both sides are in the same Gospel")
            rules.append({**rule, "op": op, "a": a, "b": b}); continue
        raise CorrectionError(f"line {no}: can't read this line:\n    {raw.rstrip()}\n  (see docs/parallels-tuning.md)")
    return rules


# ---------------------------------------------------------------- finding the words
def _flat(s):
    s = unicodedata.normalize("NFD", s.lower().replace("’", "'"))
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").replace("ς", "σ")
    return re.sub(r"\s+", " ", re.sub(r"[^\w\s]", " ", s)).strip()


def _nth(hay, needle, nth):
    pos = -1
    for _ in range(nth):
        pos = hay.find(needle, pos + 1)
        if pos < 0:
            return -1
    return pos


def resolve(passage_cols, ph, line_no):
    """Greek word indices (within the passage) that a quoted phrase names, or None if the verse
    isn't in this passage."""
    verse = next((v for v in passage_cols.get(ph["b"], []) if (v["c"], v["v"]) == (ph["c"], ph["v"])), None)
    if verse is None:
        return None
    want = _flat(ph["q"])
    if re.search(r"[α-ω]", want):  # quoted in Greek: match the Greek words themselves
        words = [_flat(w["g"]) for w in verse["words"]]
        n = len(want.split())
        hits = [i for i in range(len(words) - n + 1) if " ".join(words[i:i + n]) == want]
        if len(hits) < ph["nth"]:
            raise CorrectionError(f"line {line_no}: no \"{ph['q']}\" in the Greek of {ph['b']} {ph['c']}:{ph['v']}")
        i = hits[ph["nth"] - 1]
        return [verse["o"] + k for k in range(i, i + n)]
    # English: lay the BSB phrases end to end and see which of them the quote covers.
    text, spans = "", []
    for ch in verse["chunks"]:
        t = _flat(ch["t"])
        if not t:
            continue
        if text:
            text += " "
        spans.append((len(text), len(text) + len(t), ch.get("g", [ch["m"]])))
        text += t
    at = _nth(" " + text + " ", " " + want + " ", ph["nth"])
    if at < 0:
        at = _nth(text, want, ph["nth"])  # allow part of a word ("baptize" in "baptized")
    if at < 0:
        raise CorrectionError(f"line {line_no}: no \"{ph['q']}\" in {ph['b']} {ph['c']}:{ph['v']}, which reads:\n    "
                              + " ".join(c["t"] for c in verse["chunks"]))
    end = at + len(want)
    out = []
    for s, e, g in spans:
        if s < end and e > at:
            out += [verse["o"] + i for i in g]
    return sorted(set(out))


# ---------------------------------------------------------------- applying them
def _key(x, y):
    return (x, y, False) if ORDER.index(x) < ORDER.index(y) else (y, x, True)


def pair_up(A, B, wa, wb, align):
    """Pair the words of two phrases: identical and same-root words first (the matcher's own
    alignment), then any words left over, in order, when both sides have the same number left."""
    sub = align([wa[i] for i in A], [wb[j] for j in B])
    pairs = [(A[i], B[j], c) for i, (j, c) in sub.items()]
    la = [a for i, a in enumerate(A) if i not in sub]
    usedb = {j for j, _ in sub.values()}
    lb = [b for j, b in enumerate(B) if j not in usedb]
    if len(la) == len(lb):
        pairs += [(a, b, "v" if wa[a]["n"] == wb[b]["n"] else "e") for a, b in zip(la, lb)]
    return pairs


def apply(rules, cols, flat, pairs, align):
    """Apply the corrections that touch this passage to `pairs` ({"mk|mt": {ai: (bi, cls)}}), in place.
    Returns (rules used, whether the passage was checked by hand)."""
    used, checked = [], False
    for r in rules:
        if r["op"] == "ok":
            vs = [(v["c"], v["v"]) for v in cols.get(r["b"], [])]
            if any(r["from"] <= cv <= r["to"] for cv in vs):
                checked = True; used.append(r)
            continue
        A = resolve(cols, r["a"], r["line"])
        if A is None:
            continue
        if r["op"] == "-":
            for k, al in pairs.items():
                x, y = k.split("|")
                if r["a"]["b"] == x:
                    for ai in A:
                        al.pop(ai, None)
                elif r["a"]["b"] == y:
                    for ai in [ai for ai, (bi, _) in al.items() if bi in A]:
                        del al[ai]
            used.append(r); continue
        B = resolve(cols, r["b"], r["line"])
        if B is None:
            continue
        x, y, swap = _key(r["a"]["b"], r["b"]["b"])
        al = pairs.get(f"{x}|{y}")
        if al is None:
            continue
        if swap:
            A, B = B, A
        if r["op"] == "x":
            for ai in A:
                if ai in al and al[ai][0] in B:
                    del al[ai]
        else:  # "="
            for ai in [ai for ai, (bi, _) in al.items() if ai in A or bi in B]:
                del al[ai]
            for ai, bi, c in pair_up(A, B, flat[x], flat[y], align):
                al[ai] = (bi, c)
        used.append(r)
    return used, checked


def holds(r, cols, pairs):
    """Does the (uncorrected) matcher already do what this correction asks?"""
    if r["op"] == "ok":
        return True
    A = resolve(cols, r["a"], r["line"])
    if r["op"] == "-":
        b = r["a"]["b"]
        for k, al in pairs.items():
            x, y = k.split("|")
            if b == x and any(ai in al for ai in A):
                return False
            if b == y and any(bi in A for bi, _ in al.values()):
                return False
        return True
    B = resolve(cols, r["b"], r["line"])
    x, y, swap = _key(r["a"]["b"], r["b"]["b"])
    al = pairs.get(f"{x}|{y}", {})
    if swap:
        A, B = B, A
    linked = {ai for ai in A if ai in al and al[ai][0] in B}
    if r["op"] == "x":
        return not linked
    # "=": every word that has a partner on the other side is linked to it, and to nothing else
    if any(ai in al and al[ai][0] not in B for ai in A) or any(bi in B and ai not in A for ai, (bi, _) in al.items()):
        return False
    return len(linked) > 0
