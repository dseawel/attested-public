# Tuning Parallels

How Parallels decides which words one Gospel shares with another, how to report a match that looks wrong, and how a
change to the matcher is tested.

## What Parallels claims

Only that words were copied: where one Gospel's Greek is the same as another's in a passage they share. Not what the
differences mean, not who copied whom. Every pair is symmetric; direction belongs to the reader. It should make the case for Markan, Matthean and Lukan priority equally well.
What anyone can check comes first: identical Greek, then the same word in another form, then judgments.

## The pieces

| File | What it does |
|---|---|
| `pipeline/passages.json` | The passages (after Throckmorton's *Gospel Parallels*): which verses of each Gospel go together. |
| `pipeline/parallels.py` | Builds each passage's columns from the BSB (text, Greek, alignment) and writes `public/data/parallels/` (`index.json`, `g-NN.json`), then runs `parallels2.py`. `parallels2.py` replaces the matches its own simpler `align()` makes. |
| `pipeline/parallels2.py` | **The matcher.** Reads one Gospel as a retelling of another, phrase by phrase (below), and writes each pair's matches and edits into the `g-NN.json` files. Tuning happens here. |
| `pipeline/parallels_diff.py` | What a matcher change changed: totals by kind, and every word gained or lost, by passage. |
| `scripts/gp-summary.mjs`, `pipeline/profiles.py` | Build the summary numbers and writer profiles from the matches. Run them after the matcher. |
| `pipeline/parallels-corrections.txt`, `pipeline/corrections.py` | Hand corrections in a shorthand (below). **Not connected yet:** nothing reads them at the moment. To do: apply them after `parallels2.py`, and add a `--check` that reports which ones the matcher gets right on its own. |

In each passage, `pairs["mk|mt"]` (and `mk|lk`, `mt|lk`) lists the matches as `[ai, bi, kind]`, word indexes into
the two columns' words in order, `kind` being:

- `v` verbatim: the identical form.
- `e` reshaped: the same word in another form, or with a prefix added or dropped (ἔρχομαι / προσέρχομαι). A fourth
  value `1` means the BSB gives both the same English.
- `w` reworded: another word for the same thing, from the short named list `SAME_THING` (devil/Satan, sea/lake,
  Teacher/Master, bed/mat, boat/small boat, the demoniac's region, the two forms of "immediately").

`edits["mk|mt"]` holds the moved words (`mv`), the anchors (`an`), the phrases (`ph`) and the gaps between matched
words (`sg`: only in a, only in b, or different words on both sides).

## How the matcher works (parallels2.py)

1. **Anchors.** Runs of identical Greek (three words or more, or two with a rare word), and rare words each passage
   uses once (Galilee, tombs, swine). Rarity is measured (`FREQ`: how often a word comes in the three Gospels), not
   guessed.
2. **The spine.** The heaviest chain of anchors that keeps the same order in both texts. An anchor out of that order
   is a moved phrase.
3. **Between anchors,** words are aligned in order and classed as above.
4. **Small words** (`SMALL`: the, and, but, he, in, that, not…) count only inside a phrase, next to a word that
   matched. An everyday word (`FREQ` over 200) matches only when it's the very next thing over.
5. **Phrases.** Matched words close together on both sides make one phrase, even with a word or two between that
   differ: those are the edits inside a phrase someone kept. A lone match of a fairly common word (`FREQ` over 80)
   counts only with another match within 5 words on both sides; a name of a person or place (`NAMES`) looks 6 words
   out.
6. **Moved words.** A reshaped word moved within its phrase still matches when it isn't small, `FREQ` is 200 or
   less, its neighbours on both sides span 14 words or fewer, and there's exactly one candidate.
7. **Same word, other entry.** `SAME_WORD` joins dictionary entries that are one word: "like" (ὡς, ὡσεί, ὥσπερ),
   verbs whose tenses come from other roots (say, see), and two names: Judah (Ἰούδας / Ἰούδα) and Salmon (Luke's Σαλά).
8. **Name lists told in opposite orders** (the genealogies: Matthew counts down from Abraham, Luke up from Jesus).
   Where two texts share 8 or more names and the longest chain of them runs backwards (at least 6, and longer than
   any chain running forwards), that chain decides the name matches: names on it match, look-alike names off it
   don't (after David the lines are different men who sometimes share a name: Matthew's Eliakim and Amon aren't
   Luke's). A name Matthew says twice in a row is taken at its first use, the one that answers Luke's "son of".

Settled rules:
- Verbatim Greek is the ground truth; build out from it.
- A prefix that changes but keeps the meaning (ἐπερωτάω / ἐρωτάω) is a partial match (`e`), especially inside a run
  of other matches.
- Judge strings of consecutive words, not the nearest single word: a differing word inside a shared phrase is an edit
  to that phrase, not a reason to drop the phrase.
- **Never special-case a passage inside the matcher.** If only a rule for one passage would fix it, it's a hand
  correction.
- A rule that's too broad shows up as false matches elsewhere: a wider name rule would match
  the crucifixion's "Jesus" to the thief's "Jesus, remember me" (Luke 23:42).

## Reporting a match

The "Tell us" link beside a passage's title opens the feedback form with the passage filled in. Plain sentences work ("in
the Baptism, Luke's 'bodily form' isn't copied"). For exact words, the built-in editor (a switch in local builds; on the
site, Cmd-click or Ctrl-click three words quickly) writes this shorthand:

```
✎ [hint · ]<passage title> (<passage n>) · <authorship order>, writing <Gospel>
<Book c:v> <Greek> "<English>" [<g:c:v:i key>]
…one line per word…
<a note>
```

The hint (Should match, Copied, Reworded, Moved, Not a match) is only a guess at what looks wrong. **Every report is
looked at fresh**, with five checks:

1. **Match:** is it the same Greek (or the same word reshaped)?
2. **Partial match:** same word, another form or prefix, close meaning?
3. **Language mismatch:** does the English disagree where the Greek agrees (or the reverse)? The Greek decides.
4. **Same word, different sense:** identical Greek used for a different thing (a common verb in another scene)?
5. **False match:** a match the matcher made that isn't copying (a small or everyday word by chance)?

## Changing the matcher

1. Read the report; answer the five checks; say which words should change and why, in a few lines.
2. Decide: **a pattern** (the matcher should have caught it: a word family it doesn't know, a reach too short, an
   everyday word matched by chance) or **a one-off** (only this passage). One-offs go in the corrections file (once
   it's connected; until then, say so and keep the line with the report).
3. For a pattern: `cp -r public/data/parallels /tmp/par-before`, change `parallels2.py`, then
   `python3 pipeline/parallels.py` and `python3 pipeline/parallels_diff.py /tmp/par-before`.
4. Read the diff. Good: the words the report named changed, and anything else that moved is right. Look at every
   loss, and at the largest gains outside the passage; one wrong example is enough to narrow or drop the rule.
5. Then `node scripts/gp-summary.mjs`, `python3 pipeline/profiles.py` and `node scripts/check-data.mjs`.
6. In the pull request, say what changed, the totals (e.g. "v 12,983 → 13,010, e 2,252 → 2,270, nothing lost"), and an
   example or two from other passages.

## Running it

The matcher needs, in the folder `ATTESTED_SOURCES` names (`sources/` by default):

- `bsb-data`, the BSB's text and Greek alignment (public domain):
  ```
  git clone --depth 1 --filter=blob:none --sparse https://github.com/BSB-publishing/bsb-data
  cd bsb-data && git sparse-checkout set output/base/greek-tsv output/base/text-only
  ```
- `lex/tbesg.json`, the Greek lexicon (lemmas and roots, for the reshaped words).

```
ATTESTED_SOURCES=$PWD/sources python3 pipeline/parallels.py
```

## Open questions

- Luke 3:21's Ἰησοῦ ("Jesus", at the baptism): which "Jesus" in Matthew should it match, 3:13 or 3:16?
- Parallels is slow to click around in (about 57,000 elements: each column renders a whole Gospel, and lining the
  columns up rereads the layout). Ideas: batch the layout reads, and let passages off screen skip
  rendering (`content-visibility`).
