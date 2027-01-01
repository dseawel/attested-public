# Attested

**See which words Matthew, Mark and Luke share, matched in the Greek.** Live at [attested.study](https://attested.study).

Matthew, Mark and Luke tell many of the same stories, often in the same order and the same words. Why they agree so closely is called the synoptic problem. Attested's **Parallels** sets the three side by side, highlights the wording they share, and lets you change who wrote first to see how the evidence looks from there. It marks shared wording and nothing more: it doesn't decide who copied whom. It does the same for Chronicles beside Samuel and Kings, in the Hebrew.

Around it is a Bible reader (**Read**): the Berean Standard Bible with the Greek or Hebrew behind every word, and, for the New Testament, what each early manuscript says at that spot.

## Help improve the matching

Parallels is made by a developer and an AI. We study code, not theology. To get it right, it needs people who know these texts well.

- **You read Koine Greek, or know these Gospels well:** pick a passage you know. If a match looks wrong or one is missing, press "Tell us" beside its title. You don't need to touch any code.
- **You write code:** start with [docs/parallels-tuning.md](docs/parallels-tuning.md). It explains how the matcher works, the rules it follows, how to test a change, and what's still open. The matcher is one file, `pipeline/parallels2.py`.
- **You want to build something else with it:** please do. See [Licenses](#licenses).

Where it's weak today:

- Two people telling the same story share some ordinary words without copying.
- It usually misses the same thing said in new words.
- The same Greek word used in a different sense can still be marked.
- It only compares passages already set side by side, so wording moved to another story can be missed.
- Most passages haven't been checked by hand.

## How the matching works

It compares two Gospels in Greek, one passage at a time:

1. **Anchors:** runs of three or more identical Greek words, and rare words each passage uses once.
2. **The spine:** the heaviest chain of anchors that keeps the same order in both. An anchor out of order is a moved phrase.
3. **Between anchors:** words lined up in order, as the same form, the same word reshaped, or a named swap such as "the devil" and "Satan".
4. **Small words** ("and", "the") count only beside a word that already matched.

The results are in `public/data/parallels/`: one list of matches per pair of Gospels, for each passage.

## Run it

```bash
npm install
npm run dev       # http://localhost:5173
npm run lint
npm run build     # the static site, in dist/
node scripts/check-data.mjs
```

Node 22. It's React and Vite, with no backend beyond a small optional counter ([DEPLOYMENT.md](DEPLOYMENT.md)).

## Where things are

| Folder | What's in it |
|---|---|
| `src/components/` | The screens. `Parallels.jsx` and `GpScrolls.jsx` are Parallels; `Reader.jsx` and `EvidencePanel.jsx` are Read |
| `src/lib/`, `src/hooks/` | Addresses, data loading, audio, preferences. `lib/parallels.js` combines the pairs for the chosen writer and order |
| `src/data/` | Hand-written content: the books, the writers' choices, translation choices, notes on the Hebrew, Greek and Dead Sea Scrolls |
| `public/data/` | Built data: chapters, `parallels/`, `parallels-ot/`, word studies, audio timings, the library |
| `public/audio/` | New Testament narration, by Bob Souer |
| `pipeline/` | The Python that builds `public/data/` |
| `scripts/` | Page generation, data checks, and the library and audio tools |

On phones, Attested is a reader only. Parallels needs a tablet or a computer.

## The data

A chapter file (`mark-01.json`) has `verses`. Each verse has:

- `words`: the Greek in order, with `g` (Greek), `s` (Strong's number), `l` (dictionary form), `e` (English), `c` (attestation score, 0–100), `n` (witnesses that preserve the spot), `ed` (printed editions that have it) and `w`, each witness's reading: `st` is `same`, `spelling`, `order`, `form`, `replaced`, `omit`, `unq` (not quoted) or `lacuna`.
- `chunks`: the English in order: `t` the text, `m` the main Greek word behind it, `g` the others.
- `wd`: each witness's own words for the verse.

A Parallels passage (`parallels/g-NN.json`) has `cols` (each Gospel's verses), `pairs` (the matches, as word positions in the two texts and a kind: `v` identical, `e` reshaped, `w` reworded) and `edits` (anchors, phrases, moved words and gaps).

The **score** is how early and how widely the surviving manuscripts support a word, not the chance that the author wrote it. Each witness weighs (600 − its date) ÷ 400, kept between 0.25 and 1, and half that for amulets, fragments and quotations. The score is the weighted share that reads the word.

### Rebuilding it

```bash
mkdir -p sources && cd sources
git clone --depth 1 https://github.com/Center-for-New-Testament-Restoration/transcriptions
git clone --depth 1 https://github.com/Center-for-New-Testament-Restoration/SR
git clone --depth 1 https://github.com/BSB-publishing/bsb-data
cd .. && export ATTESTED_SOURCES=$PWD/sources
python3 pipeline/build.py 1        # Mark 1
python3 pipeline/ot_all.py         # the Old Testament
python3 pipeline/parallels.py      # the Gospels' passages and matches
node scripts/check-data.mjs
```

Each script says at the top what it reads and writes. `scripts/library/README.md` covers the books outside the Bible.

## Colors and accessibility

Mark is gold, Matthew blue and Luke pink everywhere. Samuel–Kings is violet and Chronicles sage. Please keep them: a color belongs to a book, not a screen.

The app is built for keyboard and screen reader use, and aims at WCAG 2.1 AA in light and dark. Keep text at 4.5:1 contrast, heading levels in order, and accessible names that start with the visible text.

## Licenses

- **Code:** [MIT](LICENSE). Use it, change it, build on it; keep the notice.
- **Data:** [CC BY-SA 4.0](LICENSE-DATA.md), because it builds on the Center for New Testament Restoration's transcriptions. Credit the sources and share your version the same way.
- **The Bible text** is the [Berean Standard Bible](https://berean.bible), public domain.
