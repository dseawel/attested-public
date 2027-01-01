"""Build one Old Testament chapter for the reader, from the BSB's Hebrew word list.

Prototype: the OT has no manuscript-by-manuscript scores. A chapter carries its Hebrew words (in Hebrew
order), the BSB English as phrases (in English order) tied to those words, the BSB's headings and
paragraphs, and any curated notes on where the ancient traditions disagree (src/data/traditions.js).

  python3 pipeline/ot_chapter.py 1SA 1-samuel "1 Samuel" 17

Sources: bsb-data/output/base/hebrew-tsv/<CODE>.tsv and text-only/<CODE>_<ccc>_BSB.txt (public domain).
"""
import csv
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get("ATTESTED_SOURCES", "sources")

# Headings and paragraph starts, from the BSB's tables (bereanbible.com/bsb_tables.tsv, public domain), boiled
# down to pipeline/ot-layout.json: {"BSB book name": {"chapter": "1,3,4|1=Heading|12=Heading"}} (paragraph
# starts, then headings by verse; "1-7" means every verse from 1 to 7).
ARAMAIC = list(csv.DictReader(open(os.path.join(HERE, "ot-aramaic.tsv"), encoding="utf-8"), delimiter="\t"))
OT_LAYOUT = json.load(open(os.path.join(HERE, "ot-layout.json"), encoding="utf-8"))
BSB_NAME = {"Psalms": "Psalm", "Song of Songs": "Song of Solomon"}


def layout_for(name, ch):
    cell = OT_LAYOUT.get(BSB_NAME.get(name, name), {}).get(str(ch), "")
    if not cell:
        return {}
    ps, *hs = cell.split("|")
    out = {}
    for part in filter(None, ps.split(",")):
        if "-" in part:
            a, b = map(int, part.split("-"))
            vs = range(a, b + 1)
        else:
            vs = [int(part)]
        for v in vs:
            out.setdefault(str(v), {})["p"] = 1
    for h in hs:
        v, text = h.split("=", 1)
        out.setdefault(v, {})["h"] = text
    return out


def main(code, slug, name, ch):
    rows = [r for r in csv.DictReader(open(f"{ROOT}/bsb-data/output/base/hebrew-tsv/{code}.tsv", encoding="utf-8"), delimiter="\t")
            if int(r["chapter"]) == ch]
    # The Aramaic passages (Ezra 4-7, Daniel 2-7, Jeremiah 10:11) aren't in the Hebrew list: their words come
    # from the BSB tables, in pipeline/ot-aramaic.tsv.
    rows += [r for r in ARAMAIC if r["book"] == code and int(r["chapter"]) == ch]
    eng_lines = open(f"{ROOT}/bsb-data/output/base/text-only/{code}_{ch:03d}_BSB.txt", encoding="utf-8").read().splitlines()
    # The English has a line for every verse, 1 to N. A verse can lack Hebrew: Nehemiah 7:68 isn't in the
    # Masoretic Text (the BSB adds it from other manuscripts), so it is kept as English alone.
    eng = {i + 1: line for i, line in enumerate(eng_lines)}
    vnums = sorted(eng)
    assert {int(r["verse"]) for r in rows} <= set(vnums), "Hebrew verses beyond the English"

    verses = []
    for v in vnums:
        vrows = [r for r in rows if int(r["verse"]) == v]  # English order
        if not vrows:
            verses.append({"v": v, "words": [], "chunks": [{"t": eng[v], "p": "", "nohe": 1}]})
            print(f"note {ch}:{v} has no Hebrew", file=sys.stderr)
            continue
        heb = sorted(vrows, key=lambda r: float(r["sort"]))  # inserted words carry sorts like 8132.5  # Hebrew order
        hidx = {r["sort"]: i for i, r in enumerate(heb)}
        # Pointed Hebrew without the cantillation (singing) marks, which the plan hides by default.
        words = [{"g": re.sub("[\u0591-\u05AF\u05BD]", "", r["hebrew"]).replace("׃", ""), "s": r["strong"], "e": re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", r["bsb"])).strip()} for r in heb]

        chunks, pending = [], []
        for r in vrows:
            e = re.sub(r"<[^>]+>", " ", r["bsb"]).strip()  # the tables carry a little HTML (poetry indents, lists)
            e = re.sub(r"\s+", " ", e)
            hi = hidx[r["sort"]]
            if e in ("-", "vvv", ""):
                pending.append(hi)
                continue
            if e == ". . .":
                (chunks[-1]["g"] if chunks else pending).append(hi)
                continue
            chunks.append({"t": e, "g": [hi] + pending, "m": hi, "p": ""})
            pending = []
        if pending and chunks:
            chunks[-1]["g"].extend(pending)

        # Line each phrase up with the verse's running English, to pick up its punctuation.
        text, pos = eng[v], 0
        for c in chunks:
            plain = re.sub(r"[\[\]{}]", "", re.sub(r"\s+", " ", c["t"]).strip())
            idx = text.find(plain, pos)
            if idx < 0:
                idx = text.lower().find(plain.lower(), pos)
            if idx >= 0:
                pre = text[pos:idx].strip()
                if pre and not re.search(r"[A-Za-z]", pre):
                    c["pre"] = pre
                c["t"] = text[idx: idx + len(plain)]
                pos = idx + len(plain)
                m = re.match(r"[^\sA-Za-z“‘—]*(?:\s+[”’]+)?", text[pos:])
                pos += len(m.group(0))
                c["p"] = m.group(0).replace(" ", "")
            elif code == "PSA" and v == 1 and all(x.get("sup") for x in chunks[: chunks.index(c)]):
                # A psalm's title ("A Psalm of David"): Hebrew verse 1, printed by the BSB as a line above it.
                c["t"], c["sup"] = plain, 1
            else:
                c["t"] = plain
                print(f"warn {ch}:{v} phrase not found: {plain!r}", file=sys.stderr)
        for c in chunks:  # like the NT: g lists every word a phrase covers, dropped when it's only its own
            if c["g"] == [c["m"]]:
                del c["g"]
        verses.append({"v": v, "words": words, "chunks": chunks})

    last = vnums[-1]
    layout = {v: x for v, x in layout_for(name, ch).items() if int(v) <= last}
    out = {"book": name, "chapter": ch, "testament": "ot", "lang": "he", "verses": verses, "layout": layout}
    path = os.path.join(HERE, "..", "public", "data", f"{slug}-{ch:02d}.json")
    json.dump(out, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    return len(verses)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]))
