# Other writings: where the texts come from

Each ready book is one file in `public/data/library/`, checked by `node scripts/check-data.mjs`.

- **Didache** (`didache.json`): Greek from the Open Apostolic Fathers (ed. James Tauber and Seumas Macdonald, 2019,
  a corrected text of Lake 1912; CC BY-SA 4.0); English from Kirsopp Lake, *The Apostolic Fathers* (Loeb, 1912,
  public domain). Verses were matched by chapter and verse; P.Oxy. 1782 marks follow its published contents.
- **Gospel of Thomas** (`gospel-of-thomas.json`): Coptic and word analysis from Coptic Scriptorium's
  `thomas-gospel` corpus (CC-BY 4.0); glosses from the Comprehensive Coptic Lexicon v1.2 (CC BY-SA 4.0), joined by
  `thomas-coptic.py CORPUS_TT LEXICON_XML OUT_JSON`, then merged with the English and saying titles of
  `public/data/thomas.json`.

The files built from CC BY-SA sources are CC BY-SA 4.0 too; their `credits` say so.

## Greek words (Apostolic Fathers)

`greek-words.py OPEN_APOSTOLIC_FATHERS_DIR TBESG_JSON` adds `g` to each verse of the Apostolic Fathers: per Greek
word, [dictionary form, meaning, grammar]. Dictionary forms and grammar come from Giuseppe Celano's automatic
analysis (in the Open Apostolic Fathers repository, CC BY-SA 4.0), lined up word by word, with the New Testament's
own forms as a fallback; meanings from STEPBible's TBESG lexicon (CC BY 4.0). Run it after build-fathers.py.

## Audio (computer-read)

`tts.py` reads books aloud with Kokoro, an open-source voice model (Apache 2.0), one MP3 per book (sayings and
one-page books) or per chapter, and writes the timings into each book's data file. `voices.json` says which voice
reads which book. The MP3s go in `audio-library/` (git-ignored) and are uploaded to the R2 bucket next to the Old
Testament audio: `rclone copy audio-library r2:attestedaudio/library/ --progress`. The app plays them from
`https://audio.attested.study/library/` (`LIB_AUDIO_BASE` in src/data/books.js), falling back to `public/audio/library/`.

On Windows with a GPU: `powershell -ExecutionPolicy Bypass -File scripts\library\tts-setup.ps1` once, then
`.\scripts\library\tts.ps1 --all`. Runs can stop and restart; finished chapters are kept.

**The voice picker's six voices** (Anna, Lydia, Michael, Phoebe, George, Lewis: `_sets` in `voices.json`) are recorded
with `tts.py --set <name>`, or all six in a row with `powershell -ExecutionPolicy Bypass -File scripts\library\tts-voices.ps1`.
Each voice's MP3s go in `audio-library/voices/<name>/` (48 kbps) and its timings in `public/data/library/voices/<name>/`,
leaving the books' own audio alone. Names the model doesn't know are respelled for it in `_say`.
