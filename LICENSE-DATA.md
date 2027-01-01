# Data, text and audio licenses

The MIT license in [LICENSE](LICENSE) covers the code. The data, texts and audio come from other people's work, under the terms below.

**The data files in `public/data/`, and the source data in `pipeline/`, are shared under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)**, except where a file's own credits name something freer. If you reuse them, credit Attested and the sources below, say what you changed, and share your version under the same license.

## The Bible

| What | From | License |
|---|---|---|
| English text, its alignment to the Hebrew and Greek, headings, paragraphs, footnotes | [Berean Standard Bible](https://berean.bible) ([data](https://github.com/BSB-publishing/bsb-data)) | Public domain |
| Greek manuscript transcriptions, and the collations made from them | © Alan Bunning, [Center for New Testament Restoration](https://github.com/Center-for-New-Testament-Restoration/transcriptions) | CC BY-SA 4.0 |
| Statistical Restoration Greek New Testament (editions, dictionary forms) | © Alan Bunning, [Center for New Testament Restoration](https://github.com/Center-for-New-Testament-Restoration/SR) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Word meanings and definitions, Greek and Hebrew (TBESG, TBESH) | [STEPBible.org](https://github.com/STEPBible/STEPBible-Data), based on work at Tyndale House, Cambridge; from Abbott-Smith (1922) and the abridged Brown–Driver–Briggs | CC BY 4.0 |
| King James wording by Strong's number | [tahmmee/interlinear_bibledata](https://github.com/tahmmee/interlinear_bibledata) | Public domain |
| Sources of the Torah | S. R. Driver, *An Introduction to the Literature of the Old Testament* (1891) | Public domain |
| Which Gospel passages go together | Adapted from Burton H. Throckmorton Jr., *Gospel Parallels*, 5th ed. (Thomas Nelson, 1992). Only the passage divisions; none of the book's text | Credited |

Changes: words are aligned, compared, scored and shortened. Only the short meaning and dictionary form are used from STEPBible, with its definitions in the word studies.

## The library

Each book's file in `public/data/library/` names its own translation, source, license and changes, and the app shows them at the foot of the book. In short:

| What | From | License |
|---|---|---|
| Apostolic Fathers, Greek | [Open Apostolic Fathers](https://github.com/jtauber/apostolic-fathers), ed. James Tauber and Seumas Macdonald, with Giuseppe Celano's word analysis | CC BY-SA 4.0 |
| Apostolic Fathers, English | Kirsopp Lake (1912–13), from the [Perseus Digital Library](https://github.com/PerseusDL/canonical-greekLit) | CC BY-SA 4.0 (Lake's translation is public domain) |
| Gospel of Thomas, Coptic | [Coptic Scriptorium](https://github.com/CopticScriptorium/corpora), ed. Paul C. Dilley with Caroline T. Schroeder, Lydia Bremer-McCollum and Amir Zeldes | CC BY 4.0 |
| Coptic meanings | [Coptic Dictionary Online](https://coptic-dictionary.org) (KELLIA), Comprehensive Coptic Lexicon v1.2 | CC BY-SA 4.0 |
| Words close in meaning, Thomas and the Gospels | [Open English WordNet](https://en-word.net) | CC BY 4.0 |
| Nag Hammadi and other gospels, English | Mark M. Mattison, and Samuel Zinner ed. Mark M. Mattison | Public domain |
| Deuterocanonical books and the rest | World English Bible, Brenton, Charles, James, the Ante-Nicene and Post-Nicene Fathers | Public domain |

## Audio

- `public/audio/*.mp3`: the Berean Standard Bible read by Bob Souer, from [Bible Hub](https://biblehub.com/downloads.htm), dedicated to the public domain and re-encoded for the web.
- `public/audio/library/`: a computer voice made with [Kokoro](https://github.com/hexgrad/kokoro) (Apache 2.0).
- The timings in `public/data/audio*/` were made for Attested.
- The background sounds aren't in this repository, and aren't licensed by it. See [docs/sounds.md](docs/sounds.md).

## Fonts

- The logo's letters are drawn from EB Garamond (© The EB Garamond Project Authors), and `src/assets/fraunces-placeholder.woff2` is a few letters of Fraunces (© The Fraunces Project Authors). Both are under the SIL Open Font License 1.1: [src/assets/Fraunces-OFL.txt](src/assets/Fraunces-OFL.txt).
