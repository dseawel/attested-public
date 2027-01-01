"""Parallels, second method: read one Gospel as a retelling of another, phrase by phrase.

The first method (parallels.py) aligned two passages word by word and marked any word that happened to
match. This one starts where a reader starts: from what is unmistakably shared, and works outwards.

1. Anchors. Runs of identical Greek (three words or more, or two with a rare word in them), and rare
   words each passage uses once (Galilee, tombs, swine). Rarity is measured, from how often the word
   comes in the three Gospels, not guessed.
2. The spine. The heaviest chain of anchors that keeps the same order in both texts. An anchor out of
   that order is a moved phrase.
3. Between two anchors, the words are aligned in order, and each matched word is classed:
       v  verbatim:  the identical form
       r  reshaped:  the same word in another form, or with a prefix added or dropped
                     (ἔρχομαι, "come", and προσέρχομαι, "come to")
   A small word (the, and, he) counts only inside a phrase, next to a word that matched.
4. Phrases. Matched words close together on both sides make one phrase, even with a word or two in the
   middle that differ: those are the edits inside a phrase someone kept.
5. Edits. What lies between matched words is classed by side: words only the first text has, words
   only the second has, and stretches where both have different words (a substitution, which the
   reading layer will judge as reworded or changed meaning).

Nothing here decides who copied whom: every pair is symmetric. Direction belongs to the reading layer.

Runs after parallels.py, on public/data/parallels/g-*.json, in place. Each pair's "pairs" becomes this
method's matches ([ai, bi, cls], cls v, or e for reshaped); the rest goes under "edits":
    edits[a|b] = {
      "mv": [ai, ...]                             words (of a) matched out of order: moved
      "an": [[a0, a1, b0, b1], ...]               the anchors on the spine (inclusive word ranges)
      "ph": [[a0, a1, b0, b1], ...]               phrases
      "sg": [[kind, a0, a1, b0, b1], ...]         gaps between matched words: kind a (only in a),
                                                  b (only in b), x (both, different words); -1 where empty
    }
"""
from collections import Counter
import csv, json, math, os, re, sys, unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
ROOT = os.environ.get("ATTESTED_SOURCES", "sources")
SRC = os.path.join(APP, "public", "data", "parallels")

# The article, and, but, for, he/him, in, into, that, not, be, I, you, this, who/which, a/some.
SMALL = {"G3588", "G2532", "G1161", "G1063", "G846", "G1722", "G1519", "G3754", "G3756", "G3361", "G1510", "G1473",
         "G4771", "G3778", "G3739", "G5100", "G3767", "G235", "G2443", "G1437", "G1487", "G5613", "G3753", "G5037", "G3303"}
PREFIXES = sorted(["ανα", "αν", "αντι", "αντ", "απο", "απ", "αφ", "δια", "δι", "εισ", "εκ", "εξ", "εν", "εμ", "εγ", "επι",
                   "επ", "εφ", "κατα", "κατ", "καθ", "μετα", "μετ", "μεθ", "παρα", "παρ", "περι", "προσ", "προ", "συν",
                   "συμ", "συγ", "συλ", "συσ", "υπερ", "υπο", "υπ", "υφ"], key=len, reverse=True)


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn").replace("ς", "σ")
    return re.sub(r"[^α-ω]", "", s)


LEX = json.load(open(os.path.join(ROOT, "lex", "tbesg.json"), encoding="utf-8"))


def lemma(strong):
    m = re.match(r"G(\d+)", strong or "")
    if not m:
        return ""
    e = LEX.get(f"G{int(m.group(1)):04d}") or LEX.get(f"G{int(m.group(1))}")
    return norm(e["lemma"]) if e and e.get("lemma") else ""


def root(lem):
    """A compound verb's simple verb: προσερχομαι -> ερχομαι. Only when what is left is a real word."""
    for p in PREFIXES:
        if lem.startswith(p) and len(lem) - len(p) >= 4:
            rest = lem[len(p):]
            # a second prefix (συνεκπορευομαι) comes off too
            for q in PREFIXES:
                if rest.startswith(q) and len(rest) - len(q) >= 4 and rest[len(q):] in ROOTS:
                    return rest[len(q):]
            if rest in ROOTS:
                return rest
            # elided vowels come back before a vowel or rough breathing (επ+ερχομαι)
            for v in "αεο":
                if v + rest in ROOTS:
                    return v + rest
    return lem


# How often each word comes in the three Gospels: a word's weight as evidence of copying.
FREQ = Counter()
ROOTS = set()
for code in ("MAT", "MRK", "LUK"):
    for r in csv.DictReader(open(f"{ROOT}/bsb-data/output/base/greek-tsv/{code}.tsv", encoding="utf-8"), delimiter="\t"):
        FREQ[r["strong"]] += 1
for s in list(FREQ):
    ROOTS.add(lemma(s))
TOTAL = sum(FREQ.values())


def weight(s):
    return math.log(TOTAL / (1 + FREQ.get(s, 0)))


def rare(s):
    return s not in SMALL and FREQ.get(s, 0) <= 40


def tokens(verses):
    out = []
    for v in verses:
        for w in v["words"]:
            lem = lemma(w["s"])
            out.append({"n": norm(w["g"]), "s": w["s"], "l": lem, "r": root(lem) if lem else "", "cap": w["g"][:1].isupper()})
    return out


# Different dictionary entries for the same word: "like" (ὡς, ὡσεί, ὥσπερ), and the verbs whose tenses come from
# other roots: "say" (λέγω, εἶπον, ἐρῶ), "see" (ὁράω, εἶδον, ὄψομαι), "bring/carry" (φέρω, ἤνεγκα); and Judah, which
# the dictionary lists twice, as Ἰούδας and as the undeclined Ἰούδα (Luke's genealogy); and Salmon, Boaz's father,
# whom Luke's text spells Σαλά (many copies of Luke read Σαλμών, as Matthew does).
SAME_WORD = [{"G5613", "G5616", "G5618"}, {"G3004", "G2036", "G2046", "G4483"}, {"G3708", "G1492", "G3700"}, {"G2455", "G2448"},
             {"G4533", "G4527"}]
GROUP_OF = {s: i for i, g in enumerate(SAME_WORD) for s in g}


# Another word for the same thing, a swap the Gospels make again and again: shown as reworded (w), a judgment
# (named here so anyone can check it), never as the same word. "Devil" for "Satan"; Luke's "lake" for Mark's "sea"
# and "Master" for "Teacher"; the words for a bed or mat; the boat and the small boat; the name of the region of
# the demoniac, which the copies of every Gospel spell several ways; "immediately" in its two forms.
SAME_THING = [{"G1228", "G4567"}, {"G2281", "G3041"}, {"G1320", "G1988"}, {"G2825", "G2895", "G2826"},
              {"G4143", "G4142"}, {"G1046", "G1086"}, {"G2117", "G2112"}]
THING_OF = {s: i for i, g in enumerate(SAME_THING) for s in g}


# Names of people and places: a name is the subject or setting of the words beside it.
NAMES = {"G2424", "G2491", "G4074", "G4613", "G2385", "G4091", "G2264", "G2243", "G3475", "G1138", "G1056", "G2414", "G3478", "G2446"}


def same(a, b):
    """v: identical form; r: same word reshaped (another form, or a prefix added or dropped); None."""
    if a["n"] and a["n"] == b["n"]:
        return "v"
    if a["s"] == b["s"] and a["s"] != "G3588":
        return "r"
    if a["s"] in GROUP_OF and GROUP_OF[a["s"]] == GROUP_OF.get(b["s"]):
        return "r"
    if a["s"] in THING_OF and THING_OF[a["s"]] == THING_OF.get(b["s"]) and a["s"] != b["s"]:
        return "w"
    # a prefix added or dropped (ἔρχομαι / προσέρχομαι), not swapped for another (εἰσῆλθον / ἀπῆλθον: other verbs)
    if a["r"] and a["r"] == b["r"] and a["s"] not in SMALL and b["s"] not in SMALL and (a["l"] == a["r"] or b["l"] == b["r"]):
        return "r"
    # a word of the same family (ὀφειλέτης "debtor", ὀφείλω "owe"): the same stem, five letters or more
    if a["l"] and b["l"] and a["s"] not in SMALL and b["s"] not in SMALL and len(a["l"]) >= 5 and len(b["l"]) >= 5 \
            and a["l"][:5] == b["l"][:5] and abs(len(a["l"]) - len(b["l"])) <= 4:
        return "r"
    return None


# ---------------------------------------------------------------- 1. anchors
def anchors(a, b):
    n, m = len(a), len(b)
    found = []
    # runs of identical words (longest common substrings), longest first, no overlaps
    L = [[0] * (m + 1) for _ in range(n + 1)]
    runs = []
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1):
            if a[i]["n"] and a[i]["n"] == b[j]["n"]:
                L[i][j] = L[i + 1][j + 1] + 1
    for i in range(n):
        for j in range(m):
            k = L[i][j]
            if k and (i == 0 or j == 0 or L[i - 1][j - 1] == 0):
                words = a[i:i + k]
                strong = [w for w in words if w["s"] not in SMALL]
                if not strong:
                    continue
                if k >= 3 or (k == 2 and any(rare(w["s"]) for w in strong)):
                    runs.append((i, i + k - 1, j, j + k - 1, sum(weight(w["s"]) for w in words) + 2 * k))
    usedA, usedB = set(), set()
    for r in sorted(runs, key=lambda r: -r[4]):
        if any(x in usedA for x in range(r[0], r[1] + 1)) or any(y in usedB for y in range(r[2], r[3] + 1)):
            continue
        found.append(r)
        usedA.update(range(r[0], r[1] + 1)); usedB.update(range(r[2], r[3] + 1))
    # a rare word each passage uses once
    ca, cb = Counter(w["s"] for w in a), Counter(w["s"] for w in b)
    for i, wa in enumerate(a):
        if i in usedA or not rare(wa["s"]) or ca[wa["s"]] != 1 or cb[wa["s"]] != 1:
            continue
        j = next(j for j, wb in enumerate(b) if wb["s"] == wa["s"])
        if j in usedB:
            continue
        found.append((i, i, j, j, weight(wa["s"])))
        usedA.add(i); usedB.add(j)
    # the same thing named once on each side with another word (Satan / the devil)
    for g in SAME_THING:
        ia = [i for i, w in enumerate(a) if w["s"] in g and i not in usedA]
        ib = [j for j, w in enumerate(b) if w["s"] in g and j not in usedB]
        if len(ia) == 1 and len(ib) == 1 and a[ia[0]]["s"] != b[ib[0]]["s"]:
            found.append((ia[0], ia[0], ib[0], ib[0], 3.0))
            usedA.add(ia[0]); usedB.add(ib[0])
    return found


# ---------------------------------------------------------------- 2. the spine
def spine(found):
    """The heaviest chain of anchors in the same order on both sides; the rest moved."""
    xs = sorted(found, key=lambda r: (r[0], r[2]))
    best = [x[4] for x in xs]
    prev = [-1] * len(xs)
    for i, x in enumerate(xs):
        for j in range(i):
            y = xs[j]
            if y[1] < x[0] and y[3] < x[2] and best[j] + x[4] > best[i]:
                best[i] = best[j] + x[4]; prev[i] = j
    if not xs:
        return [], []
    k = max(range(len(xs)), key=lambda i: best[i])
    chain = []
    while k >= 0:
        chain.append(xs[k]); k = prev[k]
    chain.reverse()
    moved = [x for x in xs if x not in chain]
    return chain, moved


# ---------------------------------------------------------------- 3. between anchors
def fill(a, b, a0, a1, b0, b1, out):
    """Align the words of a[a0:a1] and b[b0:b1] in order (half-open ranges)."""
    A, B = a[a0:a1], b[b0:b1]
    n, m = len(A), len(B)
    if not n or not m:
        return
    GAP = -0.5
    S = [[0.0] * (m + 1) for _ in range(n + 1)]
    P = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        S[i][0] = S[i - 1][0] + GAP; P[i][0] = 1
    for j in range(1, m + 1):
        S[0][j] = S[0][j - 1] + GAP; P[0][j] = 2
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            c = same(A[i - 1], B[j - 1])
            small = A[i - 1]["s"] in SMALL
            sc = (2.0 if c == "v" else 1.2 if c == "r" else 1.0) * (0.5 if small else 1.0) if c else -1.0
            d, u, l = S[i - 1][j - 1] + sc, S[i - 1][j] + GAP, S[i][j - 1] + GAP
            best = max(d, u, l)
            S[i][j] = best
            P[i][j] = 0 if best == d else (1 if best == u else 2)
    i, j = n, m
    while i > 0 and j > 0:
        p = P[i][j]
        if p == 0:
            c = same(A[i - 1], B[j - 1])
            if c:
                out[a0 + i - 1] = (b0 + j - 1, c)
            i -= 1; j -= 1
        elif p == 1:
            i -= 1
        else:
            j -= 1


def align(a, b):
    found = anchors(a, b)
    chain, moved = spine(found)
    out = {}
    for x in chain:
        for k in range(x[1] - x[0] + 1):
            out[x[0] + k] = (x[2] + k, same(a[x[0] + k], b[x[2] + k]) or "v")
    # the stretches between anchors (and before the first, after the last)
    bounds = [(-1, -1)] + [(x[1], x[3]) for x in chain]
    nexts = [(x[0], x[2]) for x in chain] + [(len(a), len(b))]
    for (pa, pb), (na, nb) in zip(bounds, nexts):
        fill(a, b, pa + 1, na, pb + 1, nb, out)
    # small words count only beside a matched word that isn't small
    def lonely(ai):
        bi = out[ai][0]
        for d in (-1, 1):
            x = out.get(ai + d)
            if x and x[0] == bi + d and a[ai + d]["s"] not in SMALL:
                return False
        return True
    for _ in range(2):
        for ai in [k for k in out if a[k]["s"] in SMALL]:
            if ai in out and lonely(ai):
                # keep it if a chain of small words leads to a real match (εἰς τὴν πόλιν)
                bi = out[ai][0]
                ok = False
                for d in (-1, 1):
                    k = 1
                    while (ai + d * k) in out and out[ai + d * k][0] == bi + d * k:
                        if a[ai + d * k]["s"] not in SMALL:
                            ok = True; break
                        k += 1
                if not ok:
                    del out[ai]
    mv = set()
    # words moved a few places within their phrase (ἀπήγγειλαν εἰς τὴν πόλιν / εἰς τὴν πόλιν ἀπήγγειλαν)
    usedB = {bi for bi, _ in out.values()}
    items = sorted((ai, bi) for ai, (bi, _) in out.items())
    for ai, wa in enumerate(a):
        if ai in out or wa["s"] in SMALL:
            continue
        common = FREQ.get(wa["s"], 0) > 200  # an everyday word only if it's the very next thing over
        # where this word would sit in b: between the matches around it
        before = [bi for x, bi in items if x < ai][-1:] or [-1]
        after = [bi for x, bi in items if x > ai][:1] or [len(b)]
        span = 2 if common else 4
        if common and after[0] - before[0] > 8:
            continue
        for bi in range(max(0, before[0] - span), min(len(b), after[0] + span + 1)):
            if bi not in usedB and same(wa, b[bi]) == "v":
                out[ai] = (bi, "v"); usedB.add(bi)  # in its phrase, just reordered
                break
    usedB = {bi for bi, _ in out.values()}
    n, m = len(a), len(b)
    for x in moved:
        one = x[0] == x[1]
        dist = abs(x[0] / max(n, 1) - x[2] / max(m, 1))
        if one and not ((FREQ.get(a[x[0]]["s"], 0) <= 15 or same(a[x[0]], b[x[2]]) == "w") and dist <= 0.25):
            continue
        # a moved phrase must be telling, or not far: a formula ("the Son of Man") recurs in other sentences
        has_rare = any(rare(w["s"]) and FREQ.get(w["s"], 0) <= 25 for w in a[x[0]:x[1] + 1])
        if not one and not (dist <= 0.2 or (has_rare and dist <= 0.5)):
            continue  # a lone word far from its place is more likely the same word in another sentence
        if x[1] - x[0] >= 2 or one:  # a moved run of three, or a rare word
            if all(k not in out for k in range(x[0], x[1] + 1)) and all(k not in usedB for k in range(x[2], x[3] + 1)):
                for k in range(x[1] - x[0] + 1):
                    out[x[0] + k] = (x[2] + k, same(a[x[0] + k], b[x[2] + k]) or "v")
                    mv.add(x[0] + k)
    # a cluster moved together: three or more words that aren't small, matching within a few places of each
    # other on both sides (Matthew moves "John ... preaching in the wilderness" ahead of the quotation)
    usedB = {bi for bi, _ in out.values()}
    cand = [(ai, bi, same(wa, b[bi])) for ai, wa in enumerate(a) if ai not in out and wa["s"] not in SMALL
            for bi in range(len(b)) if bi not in usedB and b[bi]["s"] not in SMALL and same(wa, b[bi])]
    taken_a, taken_b = set(), set()
    for ai, bi, c in sorted(cand, key=lambda x: (x[0], x[1])):
        if ai in taken_a or bi in taken_b:
            continue
        group = [(x, y, k) for x, y, k in cand if abs(x - ai) <= 6 and abs(y - bi) <= 6 and x not in taken_a and y not in taken_b]
        # one pairing per word, nearest first
        ga, gb, pick = set(), set(), []
        for x, y, k in sorted(group, key=lambda t: abs((t[0] - ai) - (t[1] - bi))):
            if x not in ga and y not in gb:
                ga.add(x); gb.add(y); pick.append((x, y, k))
        # two words that aren't small are enough when small words around them match too (ἐγὼ ... ὑμᾶς ... ὕδατι)
        smalls = 0
        if len(pick) == 2:
            xs, ys = [x for x, _, _ in pick], [y for _, y, _ in pick]
            sa_ = Counter(a[x]["n"] for x in range(max(0, min(xs) - 3), min(len(a), max(xs) + 4)) if a[x]["s"] in SMALL and x not in out)
            sb_ = Counter(b[y]["n"] for y in range(max(0, min(ys) - 3), min(len(b), max(ys) + 4)) if b[y]["s"] in SMALL and y not in usedB)
            smalls = sum((sa_ & sb_).values())
        if len(pick) >= 3 or (len(pick) == 2 and smalls >= 2):
            for x, y, k in pick:
                out[x] = (y, k); mv.add(x); taken_a.add(x); taken_b.add(y)
            # the small words between them that match too (ἐν τῇ ἐρήμῳ)
            for _ in range(3):  # a run of small words (ἐν τῇ) joins one word at a time
                for x in range(min(ga) - 2, max(ga) + 3):
                    if x < 0 or x >= len(a) or x in out:
                        continue
                    for y in range(min(gb) - 2, max(gb) + 3):
                        if 0 <= y < len(b) and y not in taken_b and y not in usedB and a[x]["s"] in SMALL and same(a[x], b[y]) == "v" \
                                and any(abs(x - x2) == 1 and abs(y - y2) == 1 and x2 - x == y2 - y for x2, y2, _ in pick):
                            out[x] = (y, "v"); mv.add(x); taken_b.add(y); pick.append((x, y, "v"))
                            break
    # the same word in another form, moved within its phrase (Mark's "the Spirit like a dove descending", Luke's
    # "descended the Spirit ... like a dove"): it must land among the matches of the words around it on the other side
    usedB = {bi for bi, _ in out.values()}
    for ai, wa in enumerate(a):
        if ai in out or wa["s"] in SMALL or FREQ.get(wa["s"], 0) > 200:
            continue
        near = sorted(out[x][0] for x in range(ai - 4, ai + 5) if x in out and a[x]["s"] not in SMALL)
        if len(near) < 2:
            continue
        lo, hi = near[0] - 2, near[-1] + 2
        if hi - lo > 14:
            continue  # the words around it are scattered on the other side: no phrase to move within
        hits = [bi for bi in range(max(0, lo), min(len(b), hi + 1)) if bi not in usedB and b[bi]["s"] == wa["s"]]
        if len(hits) == 1:
            out[ai] = (hits[0], same(wa, b[hits[0]]) or "r"); usedB.add(hits[0])
    # small words that swap places inside a phrase (αὐτὸς δὲ βαπτίσει ὑμᾶς / αὐτὸς ὑμᾶς βαπτίσει)
    usedB = {bi for bi, _ in out.values()}
    for ai in range(len(a)):
        if ai in out or a[ai]["s"] not in SMALL:
            continue
        near = [(x, out[x][0]) for x in range(ai - 2, ai + 3) if x in out and a[x]["s"] not in SMALL]
        for x, y in near:
            for bi in range(y - 2, y + 3):
                if 0 <= bi < len(b) and bi not in usedB and b[bi]["n"] == a[ai]["n"]:
                    out[ai] = (bi, "v"); usedB.add(bi)
                    if x in mv:
                        mv.add(ai)
                    break
            if ai in out:
                break
    # last: a small word right beside a matched word, beside its match in the other text too (ὀπίσω μου, "after me")
    usedB = {bi for bi, _ in out.values()}
    for _ in range(2):
        for ai in range(len(a)):
            if ai in out or a[ai]["s"] not in SMALL:
                continue
            for d in (-1, 1):
                nb = out.get(ai + d)
                if not nb or a[ai + d]["s"] in SMALL:
                    continue
                bi = nb[0] - d
                if 0 <= bi < len(b) and bi not in usedB and same(a[ai], b[bi]) == "v":
                    out[ai] = (bi, "v"); usedB.add(bi)
                    if (ai + d) in mv:
                        mv.add(ai)
                    break
    # Lists of names told in opposite orders (the genealogies). Matthew counts down from Abraham and Luke up from Jesus, so their
    # shared names run in opposite orders and the spine can't hold them; and after David the two lines are different
    # men who sometimes share a name (Matthew's Jacob is Joseph's father, Luke's is Isaac's son). Where two texts
    # share many names in reverse order, the names are lined up on their own: the longest chain of shared names that
    # runs backwards decides which uses are the same person. Names off that chain aren't matches.
    # A name said twice in a row in Matthew ("X fathered Y, Y fathered Z") is taken at its first use, the one that
    # answers Luke's "son of Y".
    def named(t, k):
        w = t[k]
        return w["cap"] and w["s"] not in SMALL and FREQ.get(w["s"], 0) <= 200 and not (k and key(t[k - 1]) == key(w))
    key = lambda w: GROUP_OF.get(w["s"], w["s"])  # one name under two dictionary entries is one name (Judah)
    na = {k for k in range(len(a)) if named(a, k)}
    nb = {k for k in range(len(b)) if named(b, k)}
    shared = {key(a[k]) for k in na} & {key(b[k]) for k in nb}
    if len(shared) >= 8:
        cand = sorted((i, j) for i in na for j in nb if key(a[i]) == key(b[j]))
        def longest(up):
            best = []  # best[k]: the longest chain ending at cand[k]
            for k, (i, j) in enumerate(cand):
                prev = [best[m] for m in range(k) if cand[m][0] < i and (cand[m][1] < j if up else cand[m][1] > j)]
                best.append(max(prev, key=len, default=[]) + [(i, j)])
            return max(best, key=len, default=[])
        up, down = longest(True), longest(False)
        line = down  # only lists told in opposite orders: the spine already handles a list in the same order
        if len(down) >= 6 and len(down) > len(up):
            keep = dict(line)
            for i in [i for i in out if key(a[i]) in shared and a[i]["cap"] and keep.get(i) != out[i][0]]:
                del out[i]  # a shared name the chain gives another partner, or none
                mv.discard(i)
            usedB = {v[0] for v in out.values()}
            for i, j in line:
                if i not in out and j not in usedB:
                    out[i] = (j, same(a[i], b[j]) or "v")
                    usedB.add(j)
    return out, chain, mv


# ---------------------------------------------------------------- 4–5. phrases and gaps
def phrases(out, mv, a, b, slack=2):
    """Matched words close together on both sides, in order: one phrase, with up to `slack` different
    words between matches on either side. A phrase needs a word that isn't small."""
    items = sorted((ai, bi) for ai, (bi, _) in out.items() if ai not in mv)
    res, cur = [], []
    for ai, bi in items:
        if cur and 0 < ai - cur[-1][0] <= slack + 1 and 0 < bi - cur[-1][1] <= slack + 1:
            cur.append((ai, bi))
        else:
            if cur:
                res.append(cur)
            cur = [(ai, bi)]
    if cur:
        res.append(cur)
    keep = []
    for ph in res:
        real = [p for p in ph if a[p[0]]["s"] not in SMALL]
        ai0, bi0 = ph[0]
        # company: another real match close by on both sides. A name keeps company a little further off ("Jesus from
        # Nazareth of Galilee and was baptized" / "Jesus was baptized"): it's the subject of the verb beside it.
        reach = 6 if a[ai0]["l"] and a[ai0]["l"][:1].isalpha() and FREQ.get(a[ai0]["s"], 0) and a[ai0]["s"] in NAMES else 5
        company = any(x != ai0 and abs(x - ai0) <= reach and abs(y - bi0) <= reach and a[x]["s"] not in SMALL for x, (y, _) in out.items())
        if len(ph) == 1 and not company and not rare(a[ph[0][0]]["s"]) and out[ph[0][0]][1] != "v":
            del out[ph[0][0]]  # a single common word, reshaped, alone: chance
            continue
        if len(ph) == 1 and not company and not rare(a[ph[0][0]]["s"]) and FREQ.get(a[ph[0][0]]["s"], 0) > 80:
            del out[ph[0][0]]  # a single everyday word alone (διά, ἦλθον): chance
            continue
        if real:
            keep.append([ph[0][0], ph[-1][0], ph[0][1], ph[-1][1]])
    return keep


def gaps(out, mv, n, m):
    items = sorted((ai, bi) for ai, (bi, _) in out.items() if ai not in mv)
    res = []
    pa, pb = -1, -1
    for ai, bi in items + [(n, m)]:
        ga, gb = (pa + 1, ai - 1), (pb + 1, bi - 1)
        has_a, has_b = ga[1] >= ga[0], gb[1] >= gb[0]
        if has_a or has_b:
            kind = "x" if has_a and has_b else ("a" if has_a else "b")
            res.append([kind, ga[0] if has_a else -1, ga[1] if has_a else -1, gb[0] if has_b else -1, gb[1] if has_b else -1])
        pa, pb = ai, bi
    return res


def pair(a, b):
    out, chain, mv = align(a, b)
    ph = phrases(out, mv, a, b)  # drops lone chance matches from out
    return {
        "m": [[ai, bi, c] + ([1] if ai in mv else []) for ai, (bi, c) in sorted(out.items())],
        "an": [[x[0], x[1], x[2], x[3]] for x in chain],
        "ph": ph,
        "sg": gaps(out, mv, len(a), len(b)),
    }


def eng(w):
    t = re.sub(r"[\[\]{}().,;:!?“”‘’'\"]", "", (w.get("e") or "").lower()).strip()
    return "" if t in ("", "-", "vvv", ". . .") else t


def kind(strong):
    """noun, name, verb or other, from the lexicon's part of speech."""
    m = re.match(r"G(\d+)", strong or "")
    e = m and (LEX.get(f"G{int(m.group(1)):04d}") or LEX.get(f"G{int(m.group(1))}"))
    mo = (e or {}).get("morphology", "")
    if mo.startswith("N:"):
        return "name"
    if mo.startswith("G:N"):
        return "noun"
    if mo.startswith("G:V"):
        return "verb"
    return "other"


KIND_W = {"noun": 1.0, "name": 0.9, "verb": 0.55, "other": 0.3}


def focus(p):
    """For each Gospel in a passage, the word it opens on: a noun (or a name) the others share, the likely subject
    or object of a sentence, in the thick of shared wording, rare rather than everyday, and near the top.
    Returns {gospel: [chapter, verse, index in verse]}."""
    cols = p["cols"]
    out = {}
    for g, verses in cols.items():
        words, where = [], []
        for v in verses:
            for i, w in enumerate(v["words"]):
                words.append(w); where.append([v["c"], v["v"], i])
        n = len(words)
        if not n:
            continue
        hits = {}  # word index -> {other gospel: cls}
        for key, pairs in p["pairs"].items():
            x, y = key.split("|")
            if g not in (x, y):
                continue
            other = y if g == x else x
            for ai, bi, c, *_ in pairs:
                k = ai if g == x else bi
                hits.setdefault(k, {})[other] = c
        if not hits:
            continue
        others = len(cols) - 1
        top = max(weight(w["s"]) for w in words) or 1
        best, score = None, -1.0
        for k, h in hits.items():
            w = words[k]
            if w["s"] in SMALL or (w.get("e") or "").strip() in ("", "-", "vvv", ". . ."):
                continue  # and one the English shows
            kw = KIND_W[kind(w["s"])]
            shared = len(h) / max(others, 1)
            # Matthew and Luke open with Mark on the desk (the default order), so a word Mark shares shows best
            if g != "mk" and "mk" in cols and "mk" not in h:
                shared *= 0.4
            verb = 1.2 if all(c == "v" for c in h.values()) else 1.0
            dense = sum(1 for j in range(max(0, k - 5), min(n, k + 6)) if j != k and j in hits and words[j]["s"] not in SMALL)
            rare_ = (weight(w["s"]) / top) ** 2  # a rare word tells the story; an everyday one could be anywhere
            sc = kw * (0.6 + 0.4 * shared) * verb * (1 + min(dense, 8) / 4) * rare_ * (1 - 0.35 * k / n)
            if sc > score:
                best, score = k, sc
        if best is not None:
            out[g] = where[best]
    return out


def main():
    """Rewrites each passage's pairs in public/data/parallels/g-*.json with this method's matches
    (cls v, or e for reshaped, as the app reads them), and keeps the rest of what it found (anchors,
    phrases, edits, moved words) under "edits", for the reading layers to come. Run after parallels.py."""
    n = 0
    for f in sorted(os.listdir(SRC)):
        if not f.startswith("g-") or not f.endswith(".json"):
            continue
        path = os.path.join(SRC, f)
        data = json.load(open(path, encoding="utf-8"))
        for p in data.values():
            toks = {b: tokens(p["cols"][b]) for b in p["cols"]}
            p["edits"] = {}
            for key in list(p["pairs"]):
                x, y = key.split("|")
                q = pair(toks[x], toks[y])
                A = [w for v in p["cols"][x] for w in v["words"]]
                B = [w for v in p["cols"][y] for w in v["words"]]
                # a reshaped word the BSB renders the same in English ("like" for ὡς and ὡσεί): 4th element 1, so the
                # English shows it as the same word, while the Greek still shows the different form
                p["pairs"][key] = [[ai, bi, "e" if c == "r" else c] + ([1] if c == "r" and eng(A[ai]) and eng(A[ai]) == eng(B[bi]) else [])
                                   for ai, bi, c, *_ in q["m"]]
                p["edits"][key] = {"mv": [ai for ai, bi, c, *rest in q["m"] if rest], "an": q["an"], "ph": q["ph"], "sg": q["sg"]}
            p.pop("pairs2", None)
            p["focus"] = focus(p)
            n += 1
        json.dump(data, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"{n} passages rematched in {SRC}")


if __name__ == "__main__":
    main()
