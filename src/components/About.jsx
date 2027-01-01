import { useMedia } from '../hooks/useMedia.js';
import { PHONE_QUERY } from '../hooks/useHashRoute.js';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { READY, SHOWN } from '../data/library.js';
import { aboutUrl, refToUrl } from '../lib/reference.js';
import { bookBySlug } from '../data/books.js';
import { REPO_URL, SUGGEST_URL } from '../config.js';
import Timeline from './Timeline.jsx';
import BookLink from './BookLink.jsx';
import BsbNote from './BsbNote.jsx';
import Logo from './Logo.jsx';
import { useChapter } from '../hooks/useData.js';
import { EDITION_GROUPS, STATUS, statusFor } from '../lib/evidence.js';
import { DATES_SOURCE, FURTHER_READING, GOSPEL_DATES } from '../data/scholarship.js';

// The explainer: what Attested shows, how to read it, and where everything comes from.
// The Torah's sources: Wellhausen's dating (years BCE) and the history of the idea.
const DH_BARS = [
  { s: 'J', label: 'the Yahwist, in Judah', from: 950, to: 850, row: 0 },
  { s: 'E', label: 'the Elohist, in Israel', from: 850, to: 750, row: 1 },
  { s: 'D', label: 'Deuteronomy', from: 640, to: 600, row: 0 },
  { s: 'P', label: 'the Priestly source', from: 550, to: 450, row: 1 },
];
const DH_EVENTS = [
  { at: 930, label: 'The kingdom divides' },
  { at: 722, label: 'Samaria falls' },
  { at: 622, label: 'Josiah’s reform' },
  { at: 587, label: 'Exile', low: true },
];
const pct = (y) => `${((1000 - y) / 600) * 100}%`;
const DH_HISTORY = [
  ['1753', 'Jean Astruc notices Genesis switching between “God” and “the LORD,” and proposes that Moses worked from older documents.'],
  ['1805', 'W. M. L. de Wette ties Deuteronomy to the book of the law found in the Temple under King Josiah (2 Kings 22).'],
  ['1878', 'Julius Wellhausen orders the sources J, E, D, P, moving P from the oldest to the latest: Israel’s priestly law came after the prophets.'],
  ['1891', 'S. R. Driver sets out the division verse by verse in English. Attested follows his tables.'],
  ['1943', 'Martin Noth reads Deuteronomy through Kings as one Deuteronomistic History, so the sources stop at Numbers, not Joshua.'],
  ['1970s', 'John Van Seters dates J to the exile; Rolf Rendtorff doubts continuous sources at all, proposing blocks of tradition joined later.'],
  ['Today', 'Many scholars, mostly in Europe, speak of P and non-P, without a separate E; the Neo-Documentarians (Joel Baden, Baruch Schwartz) keep J, E and P as whole documents.'],
];

// Which About this is, from the section it opens at: Read's own, or the general one (#about-app). Parallels explains
// itself in place, in its ? menu.
export const aboutScope = (anchor) => (anchor === 'about-app' ? 'app' : 'read');
export const ABOUT_TITLE = { read: 'About', app: 'About' };

// Every source, in full: the whole list in How it works, and behind "Full list" in About.
const FullSources = () => (
  <ul>
    <li>English text, its Hebrew and Greek with the word-by-word alignment, headings, paragraphs and the footnotes behind the Old Testament quotations: the <a href="https://berean.bible" target="_blank" rel="noopener">Berean Standard Bible</a>, public domain.</li>
    <li>Manuscript transcriptions: Alan Bunning, <a href="https://greekcntr.org" target="_blank" rel="noopener">Center for New Testament Restoration</a>, CC BY-SA 4.0. Attested’s collation data is shared under the same license.</li>
    <li>The CNTR’s Statistical Restoration, used for the editions and for dictionary forms: Alan Bunning, Center for New Testament Restoration, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</li>
    <li>Manuscript dates: the CNTR’s own catalog (<a href="https://greekcntr.org/manuscripts/">greekcntr.org/manuscripts</a>), which draws on the INTF list and Trismegistos. Manuscript detail pages: the INTF’s <a href="https://ntvmr.uni-muenster.de" target="_blank" rel="noopener">New Testament Virtual Manuscript Room</a>.</li>
    <li>Meanings of manuscripts’ different words: glosses from STEPBible’s Translators Brief lexicon (TBESG), by Tyndale House Cambridge, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>; word forms matched using CNTR’s Statistical Restoration.</li>
    <li>Definitions in the word studies: the senses in G. Abbott-Smith’s <i>Manual Greek Lexicon of the New Testament</i> (1922) and in the abridged Brown–Driver–Briggs Hebrew lexicon, through STEPBible’s TBESG and TBESH, by Tyndale House Cambridge, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</li>
  <li>Meanings of Hebrew and Aramaic words: glosses from STEPBible’s Translators Brief lexicon for Hebrew (TBESH, after the abridged Brown–Driver–Briggs), by Tyndale House Cambridge, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</li>
    <li>Dates of the books: <a href={DATES_SOURCE.url} target="_blank" rel="noopener">Bart Ehrman’s synopsis of each book ↗</a>; for the Gospels, <a href={GOSPEL_DATES.url} target="_blank" rel="noopener">{GOSPEL_DATES.source} ↗</a>.</li>
    <li>Parallel passages: adapted from Burton H. Throckmorton Jr., <BookLink id="throckmorton">Gospel Parallels</BookLink>, 5th ed. (Thomas Nelson, 1992). Kings and Chronicles: found by Attested from the Hebrew, verse by verse.</li>
    <li>Computer voices: made with <a href="https://github.com/hexgrad/kokoro" target="_blank" rel="noopener">Kokoro</a>, an open-source speech model, Apache 2.0.</li>
    <li>Apocryphal books: the translations named in each book’s own sources.</li>
    <li>Audio: the Berean Standard Bible read by Bob Souer, from <a href="https://biblehub.com/downloads.htm">Bible Hub</a>; the narration is dedicated to the public domain. Verse timings are our own, computed from the recording.</li>
  </ul>
);

export default function About({ catalog, book = bookBySlug('mark'), anchor, scroller }) {
  const phone = useMedia(PHONE_QUERY); // phones are a reader only: say so where it matters
  const scope = phone ? 'read' : aboutScope(anchor);
  const read = scope === 'read', app = scope === 'app';
  // Opened at one section (the ? beside Sources, the BSB link, "What the underlines mean"): show only that part, and
  // a link to the rest. Opened at the top, or as About Attested: all of it.
  const root = useRef(null);
  const only = anchor && anchor !== 'about' && anchor !== 'about-app';
  useLayoutEffect(() => {
    const box = root.current;
    if (!box) return undefined;
    const clear = () => { box.classList.remove('about-one'); box.querySelectorAll('[data-only],[data-path]').forEach((x) => { x.removeAttribute('data-only'); x.removeAttribute('data-path'); }); };
    clear();
    const el = only ? document.getElementById(anchor) : null;
    if (!el || !box.contains(el) || el === box) return clear;
    el.setAttribute('data-only', '');
    for (let p = el.parentElement; p && p !== box; p = p.parentElement) p.setAttribute('data-path', '');
    box.classList.add('about-one');
    return clear;
  }, [anchor, only, scope]);
  useEffect(() => {
    const el = anchor && anchor !== 'about' ? document.getElementById(anchor) : null;
    if (!el) { if (scroller?.current) scroller.current.scrollTop = 0; return undefined; }
    // The page above the section keeps settling after it opens (the web fonts arrive, the charts draw), which
    // pushed the section down out of place. Hold it at the top until that's done, or until the reader scrolls.
    const go = () => el.scrollIntoView({ block: 'start' });
    go();
    let held = true;
    const stop = () => { held = false; };
    const box = scroller?.current ?? window;
    for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) box.addEventListener(ev, stop, { passive: true });
    const ro = new ResizeObserver(() => { if (held) go(); });
    ro.observe(el.parentElement ?? el);
    document.fonts?.ready.then(() => { if (held) go(); });
    const t = setTimeout(stop, 2500);
    return () => {
      held = false; clearTimeout(t); ro.disconnect();
      for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) box.removeEventListener(ev, stop);
    };
  }, [anchor, scroller]);

  // The whole screen, on a computer (not one subject opened from the text): short. What it's for, the
  // translation, the sources and the name. Everything else explains itself where it's used.
  if (!phone && !only) return (
    <div className="about about-short" ref={root}>
      <section id="about-open">
        <h2>Free and open</h2>
        <p>Attested is free, with no ads and no accounts, and its <a href={REPO_URL} target="_blank" rel="noopener">code is public on GitHub ↗</a>. Visits and a few taps are counted
          anonymously, with no cookies. Much of it was built with the help of AI; if you find a mistake, please send feedback.</p>
      </section>
      <section id="about-translation">
        <h2>The Berean Standard Bible</h2>
        <p>A modern translation that’s free to share. Every English word is tied to the Hebrew or Greek beneath it, which is how
          Parallels can show, in English, the exact words one Gospel shares with another.</p>
      </section>
      <section id="about-sources">
        <h2>Sources and licenses</h2>
        <dl className="about-srcs">
          <dt>Text</dt><dd>The Berean Standard Bible, with its Hebrew and Greek · public domain</dd>
          <dt>Manuscripts</dt><dd>Center for New Testament Restoration · CC BY-SA 4.0, and Attested’s own data under the same</dd>
          <dt>Meanings</dt><dd>STEPBible’s lexicons, Tyndale House Cambridge · CC BY 4.0</dd>
          <dt>Parallels</dt><dd>After Throckmorton’s <i>Gospel Parallels</i>; Kings and Chronicles found from the Hebrew</dd>
          <dt>Audio</dt><dd>Bob Souer · public domain; computer voices made with Kokoro · Apache 2.0</dd>
          <dt>Code</dt><dd><a href={REPO_URL} target="_blank" rel="noopener">On GitHub ↗</a> · MIT</dd>
          <dt>Scholarship</dt><dd>Named where it’s used</dd>
        </dl>
        <details className="about-full">
          <summary>Full list</summary>
          <FullSources />
        </details>
      </section>
      <section id="about-name">
        <h2>The name and the logo</h2>
        <div className="about-logo" aria-hidden="true"><Logo variant="mark" height={56} /><Logo className="about-word" height={28} /></div>
        <p>In textual criticism a reading is <i>attested</i> when manuscripts support it, and scholars call those manuscripts
          witnesses. The mark is a Greek alpha under the overline scribes drew above sacred names, set in EB Garamond.</p>
      </section>
    </div>
  );

  return (
    <div className="about" ref={root}>
      <div className="about-head">
        <h1 id="about-app">{phone ? 'How Attested works' : ABOUT_TITLE[scope]}</h1>
        {phone ? (
          <p className="lede">
            Every word of the New Testament is underlined by how well the earliest manuscripts support the Greek behind it.
            Here is how to read the underlines, and where the manuscripts come from.
          </p>
        ) : read ? (
          <p className="lede">
            Read shows the New Testament word by word, with how well the earliest manuscripts support the Greek behind an
            English Bible, and the Old Testament in Hebrew, with notes where the ancient traditions disagree. Beside the Bible
            are the other writings Jews and Christians read, kept or lost.
          </p>
        ) : (
          <p className="lede">
            Attested shows the patterns in the Bible’s text, in two tools: <b>Read</b>, the text with its manuscript
            evidence, and <b>Parallels</b>, the Gospels and Kings &amp; Chronicles side by side. Each explains itself where you use it: Read in <a href={aboutUrl()}>How Read works</a>, and Parallels in its own ? menu.
          </p>
        )}
        {phone ? (
          <nav className="about-toc" aria-label="On this page">
            <a href={aboutUrl('phone')}>Finding your way</a>
            <a href={aboutUrl('nt')}>The New Testament</a>
            <a href={aboutUrl('score')}>How the score works</a>
            <a href={aboutUrl('bsb')}>The translation: BSB</a>
            <a href={aboutUrl('ot')}>The Old Testament</a>
            <a href={aboutUrl('dh')}>The Torah’s sources</a>
            <a href={aboutUrl('library')}>Apocryphal books</a>
            <a href={aboutUrl('install')}>Home Screen</a>
            <a href={aboutUrl('open')}>Free and open</a>
            <a href={aboutUrl('sources')}>Sources</a>
            <a href={aboutUrl('name')}>The name and logo</a>
          </nav>
        ) : read ? (
          <nav className="about-toc" aria-label="On this page">
            <a href={aboutUrl('nt')}>The New Testament</a>
            <a href={aboutUrl('score')}>How the score works</a>
            <a href={aboutUrl('ot')}>The Old Testament</a>
            <a href={aboutUrl('dh')}>The Torah’s sources</a>
            <a href={aboutUrl('library')}>Apocryphal books</a>
            <a href={aboutUrl('reading-list')}>Further reading</a>
            <a href={aboutUrl('open')}>Free and open</a>
            <a href={aboutUrl('sources')}>Sources</a>
          </nav>
        ) : (
          <nav className="about-toc" aria-label="On this page">
            <a href={aboutUrl('name')}>The name and logo</a>
            <a href={aboutUrl('open')}>Free and open</a>
            <a href={aboutUrl('install')}>Home Screen</a>
            <a href={aboutUrl('sources')}>Sources</a>
            <a href={aboutUrl('suggest')}>Suggest something</a>
          </nav>
        )}
      </div>

      {phone && (
        <section id="about-phone">
          <h2>Finding your way</h2>
          <ul className="about-list">
            <li><b>The bar at the top</b> holds home and search on the left, and <b>Aa</b> and this page on the right. As you scroll, the chapter’s title moves up into it.</li>
            <li><b>Tap the title at the top</b> to choose a book. A list of every book slides in: the Old Testament, the New Testament and <b>Apocryphal</b> books (outside the Bible, ending with the Nag Hammadi texts), with buttons to jump to each. It opens at the book you’re reading; tap a book to see its chapters right under it. Search finds a book, or goes straight to a verse such as John 3:16.</li>
            <li><b>Under the title</b>, switch between the English and the Greek (or the Hebrew). <b>BSB</b>, beside the title, explains the translation.</li>
            <li><b>The bar at the bottom</b> turns back and forward a chapter, starts Listen (the play button) and shares the chapter. It slides away as you read down the page and comes back when you scroll up.</li>
            <li><b>Tap a word</b> to open its evidence in a sheet from the bottom; the verse stays in view above it.</li>
            <li><b>Aa</b> opens a sheet for the size of the text, a serif or sans font, and snug or roomy lines, with the page still showing above it as it changes.</li>
            <li><b>Listen</b> opens a player at the bottom. A ring turns on the play button until the sound starts, and the verse being read stays in view, above any sheet that is open.</li>
            <li><b>Parallels</b>, Attested’s other tool, is made for a tablet or computer: a link to it opened here takes you to the reader, with a button to copy the link for later.</li>
          </ul>
        </section>
      )}

      {read && (
      <section id="about-nt">
        <h2>The New Testament</h2>
        <div id="about-example">
          <h3>One example</h3>
          <Example />
        </div>

        <div id="about-reading">
          <h3>How to read it</h3>
          <ul className="legend">
            <li><span className="u b-likely">dotted gray</span> 70–89: likely original; a few manuscripts differ.</li>
            <li><span className="u b-contested">amber</span> 50–69: contested; the manuscripts are divided.</li>
            <li><span className="u b-doubtful">red</span> under 50: doubtful; most early manuscripts read something else.</li>
            <li>No underline: 90 or above. Most words in the New Testament are read the same way by every early manuscript that survives.</li>
          </ul>
          <p>Every word is shaded by how well the early manuscripts support it, and each chapter opens with its attestation strip and a one-line summary. The switches under it choose what shows in the text; “More” opens the chapter’s numbers, the manuscript timeline and the key to the underlines.</p>
          <p>{phone ? 'Tap a word to see its Greek and open the evidence in a sheet:' : 'Hover over a word to see its Greek. Select it to open the evidence:'} each manuscript’s reading, oldest first, written in capitals as the scribe wrote it. Sacred names such as ΘΥ (God) carry the scribes’ overline.</p>
          <p>{!phone && 'In Matthew, Mark and Luke, three small dots at the start of a passage show which of the three Gospels tell it (filled where one does); point at them to see the passage and each Gospel’s reference, and select them to open it in Parallels. The switch above the chapter hides them. Another switch, '}{phone && 'A switch above the chapter, '}“Later layers”, off unless you turn it on and shown only in chapters that have one, adds a dotted band where scholars argue a passage that every copy has was added later, joined on from another letter, or quoted from something older, such as John 21 or the hymn in Philippians 2. These are scholars’ judgments, not counts, so they never change the shading: each band says how widely the view is held.</p>
          <p>Switch to <b lang="grc">Ἑλληνικά</b> to read the Greek itself. {phone ? <>Tapping a Greek word shows its English, and “English under words” turns the page into an interlinear.</> : <>Hovering a Greek word shows its English, and “Show English under each word” turns the page into an interlinear.</>} The Greek has no punctuation here, and neither did the earliest manuscripts.</p>
          <p>{phone ? 'A ◆ marks a word where translating it takes a judgment call; tap it to see the choice.' : <>The ← and → keys turn the page, here and in Parallels. Select the book’s name at the top to choose another book: a search box at the top finds a book or goes straight to a verse. A ◆ marks a word where translating it takes a judgment call; select it to see the choice.</>} From Genesis to Joshua, the <b>Sources</b> switch tints the text by source, as in a highlighted study Bible, with a line in the margin for each, following S. R. Driver’s <i>Introduction to the Literature of the Old Testament</i> (1891): P, the Priestly source, in green, on which critics practically agree; and the rest, the non-Priestly material, as J, the Yahwist, in blue. Beside it, <b>Split J and E</b> divides that material as Driver did, with E, the Elohist, in ochre; it is the least certain line, and where Driver leaves J and E undivided (most of Numbers, and Joshua) it shows as JE, its margin line striped in both colors. Deuteronomy is D, in rust; in Joshua, D marks Driver’s Deuteronomic editor, and Leviticus is all P. Verses scholars divide differently, or that Driver gives to the compiler, stay untinted too. The switch is also the key: its letters light up for the sources in the chapter, and its <b>?</b> opens <a href={aboutUrl('dh')}>The Torah’s sources</a>.{phone ? ' The margin letters don’t fit on a phone, so the switch floats under the header as you read, as the key to the colors.' : ''}</p>
          <p><b>Aa</b>, {phone ? 'in the bar at the top' : 'beside Share'}, sets how the text looks: its size{phone ? ' (starting from your phone’s own text size where the browser shares it)' : ''}, a serif or sans font, and snug or roomy lines. The choice is kept on your device.</p>
          <p><b>Listen</b> reads the chapter aloud and highlights each verse as it’s read. It starts at the verse you’re looking at, so you can scroll to a place and press play, and it carries on into the next chapter.{phone && ' A ring turns on the play button until the sound starts, and the verse being read stays in view, above any sheet that is open.'}{!phone && <> Whenever a link in the page takes you from one part of Attested to another (Read or Parallels), a “Back to” button at the bottom returns you to where you were: the verse or the passage you left. Close it with its ×; it also goes away once you move on to another chapter, passage or section, and the tabs at the top never bring it up.</>}</p>
          <dl className="statuses">
            {Object.entries(STATUS).map(([k, s]) => (
              <div key={k}><dt><span className={`st ${s.tone}`}>{s.label}</span></dt><dd>{STATUS_HELP[k]}</dd></div>
            ))}
          </dl>
        </div>

        <div id="about-quotations">
          <h3>Old Testament quotations</h3>
          <p>Where a writer quotes the Old Testament, the quotation is set off with a rule in the margin and labeled with its source. {phone ? 'Tap the label' : 'Select the label'} to read the Old Testament verse beside it.</p>
          <p>Many quotations follow the Septuagint, the Greek translation of the Hebrew scriptures that most early Christians read, and these are marked “Greek OT.” A few match the Dead Sea Scrolls rather than the later standard Hebrew text, and some blend two passages into one. Which verses are quoted, and where each quotation begins and ends, come from the BSB’s own footnotes and quotation marks.</p>
        </div>

        <div id="about-words">
          <h3>Word studies</h3>
          <p>{phone ? 'Tap' : 'Select'} a word and choose “Word study” to see every place that Greek word appears in the New Testament and each way the BSB translates it, most common first. It shows how much a translator decides: one Greek word can become a dozen English ones.</p>
          <p className="small">Words are matched by Strong’s number. Small words the BSB adds around a translation (“of the,” “a”) are folded away, and singular and plural are counted together, so the list shows real choices rather than grammar.</p>
        </div>

        <div id="about-manuscripts">
          <h3>The manuscripts</h3>
          <p>
            Attested uses every early Greek witness in the Center for New Testament Restoration’s open transcriptions: manuscripts,
            amulets and other fragments, and quotations in early Christian writers. For {book.name} that is {catalog.witnesses.length} witnesses,
            shown below with the dates the CNTR gives them.
          </p>
          <Timeline catalog={catalog} book={book} />
          <p className="small">Manuscript dates are estimates, mostly from handwriting, so they are shown as ranges. Hundreds of later copies exist and are not included yet.</p>
        </div>
      </section>
      )}

      {read && (
      <section id="about-score">
        <h2>How the score works</h2>
        <p>Each witness that preserves the spot gets a weight. Older is heavier: weight = (600 − date) ÷ 400, kept between 0.25 and 1. Amulets, fragments and quotations in early writers count half, because they often quote loosely. Words lost to damage are left out, not counted against the word.</p>
        <p>The score is the weighted share of witnesses that read the word. Spelling differences and changes in word order still count as agreement; a different grammatical form counts half.</p>
        <WorkedExample catalog={catalog} />
        <h3>What the score is, and what it isn’t</h3>
        <p>The score measures <b>attestation</b>: how early and how widely the surviving manuscripts support a reading. It is not the probability that the author wrote that word, and it isn’t a verdict. Two things it can’t see:</p>
        <ul>
          <li><b>Which copies are independent.</b> Ten manuscripts copied from one lost ancestor are really one witness, while two from different families are two. The score counts each manuscript separately.</li>
          <li><b>Which copy preserves the older reading.</b> A later manuscript can carry an early text, and an early one can carry a scribe’s change. Scholars also weigh internal evidence, such as which reading best explains how the others arose, and scribes’ habits.</li>
        </ul>
        <p>Professional editions weigh both, so where they and the score disagree, the editions deserve the benefit of the doubt. The ending of Mark (16:9–20) is the clearest case.</p>
        <p>The score also doesn’t treat every difference the same. A spelling difference or a change of word order counts as agreement, so it doesn’t lower the score; a different form counts half; a different word, or a word left out, counts against it. Each word’s evidence says which kind of difference the manuscripts show.</p>

        <div id="about-editions">
          <h3>The printed editions</h3>
          <p>Each word also shows whether four printed Greek New Testaments include it. They don’t affect the score, which comes only from the manuscripts. They fall into two traditions, and a variant is often a split between them.</p>
          <p>What they add is judgment. The score counts manuscripts; an edition’s editors weighed what a count can’t see, such as which copies descend from which and which reading best explains how the others arose. The manuscripts are the evidence, and the editions are scholars’ verdicts on it. They also show which text people actually read. The Textus Receptus was the Greek behind the King James Version and most Protestant Bibles for over three centuries, though it rests on a handful of late copies; a few of its readings, like the Trinity wording in 1 John 5:7 added in its 1522 edition, appear in only a few late Greek manuscripts. The Byzantine text is what most churches copied and read for about a thousand years. Westcott–Hort marked the turn to the earliest manuscripts behind most modern translations. So when the two traditions split on a word, that is often why a King James and a modern Bible read differently. When all four agree, the word is settled across every tradition.</p>
          {EDITION_GROUPS.map((g) => (
            <div key={g.key} className="ed-group">
              <h4>{g.label}</h4>
              <ul>{g.items.map((e) => <li key={e.id}><b>{e.short}</b>: {e.name}. {e.about}</li>)}</ul>
            </div>
          ))}
          <p className="small">The Nestle–Aland text used by most modern translations is copyrighted, so it isn’t shown. Westcott–Hort and the SR stand in for it reasonably well.</p>
        </div>

        <p className="callout">
          <b>The score is about the Greek, not the English.</b> It measures how well the early manuscripts attest a Greek word.
          Whether the BSB translates that word well is a separate question that Attested does not try to answer.
        </p>

        <div id="about-bsb" data-title="BSB">
          <BsbNote phone={phone} />
        </div>
      </section>
      )}

      {read && (
      <section id="about-ot">
        <h2>The Old Testament</h2>
        <p>All 39 books of the Old Testament read in the Berean Standard Bible, with the Hebrew behind it. {phone ? 'Tap a word to see its Hebrew.' : 'Hover over a word to see its Hebrew; select it to open it in the panel.'} Switch to <b lang="he">עברית</b> to read the Hebrew itself, right to left; a few chapters of Ezra and Daniel are in Aramaic, and say so. Verses the BSB supplies from other manuscripts because the Hebrew lacks them are marked.</p>
        <p>The Old Testament has no word-by-word scores. Its standard Hebrew text, the Masoretic text, was copied so carefully for a thousand years that the medieval manuscripts barely differ, so a count of them would say little. The differences that matter are between traditions: the Hebrew, the Greek translation called the Septuagint, and the Dead Sea Scrolls, a thousand years older than the oldest complete Hebrew Bible. So instead of scores, the Old Testament carries notes where those traditions disagree: who reads what, and when, and what scholars say. They show as amber words, or as a band over verses one tradition lacks; {phone ? 'they are always on, and their switch is under More. There are few so far, starting with Goliath in 1 Samuel 17.' : <>the switch under the chapter heading turns them off. There are few so far, starting with Goliath in 1 Samuel 17.</>}</p>
        <p className="small">Listen covers the whole Bible, read by Bob Souer (the BSB audio, public domain). The verse timings are worked out by speech recognition, so the highlight can run a moment early or late.</p>
      </section>
      )}

      {read && (
      <section id="about-dh">
        <h2>The Torah’s sources</h2>
        <p>Read closely, the first books of the Bible tell some stories twice, call God by different names, and change style mid-chapter. The Documentary Hypothesis explains this as four older sources woven into one text: <b className="src-ink src-J">J</b>, the Yahwist, who calls God “the LORD” from the start; <b className="src-ink src-E">E</b>, the Elohist, who calls him “God” until Moses learns his name; <b className="src-ink src-D">D</b>, Deuteronomy; and <b className="src-ink src-P">P</b>, the Priestly source, with its dates, genealogies and ritual. {phone ? 'In the reader' : 'In Read'}, from Genesis to Joshua, the <b>Sources</b> switch tints the text by source, with a line in the margin for each, following S. R. Driver’s <i>Introduction to the Literature of the Old Testament</i> (1891). <b>Split J and E</b>, beside it, divides the non-Priestly material as Driver did; it is the least certain line. Verses Driver gives to an editor, or leaves undecided, stay untinted.</p>
        <p>Three books work differently. Leviticus is all P; chapters 17–26 stand apart within it, an older collection of laws, the Holiness Code (H). Deuteronomy is D, a source of its own, with a little of JE and P joined in around the death of Moses. In Joshua, D is not a source woven in but an editor steeped in Deuteronomy, who reworked the older story with speeches and sweeping summaries; Driver read Joshua as the end of the same sources (the Hexateuch), while since Martin Noth many scholars read it as the start of one history running through Kings.</p>
        <h3>When the classic model dates them</h3>
        <div className="dh-tl" role="img" aria-label="J about 950 to 850 BCE, in Judah; E about 850 to 750, in the northern kingdom; D about 640 to 600, tied to King Josiah's reform in 622; P about 550 to 450, during and after the exile.">
          {DH_BARS.map((b) => (
            <div key={b.s} className={`dh-bar src-${b.s}`} style={{ '--from': pct(b.from), '--to': pct(b.to), '--row': b.row }}>
              <b>{b.s}</b> {b.label}<span className="dh-when">, c. {b.from}–{b.to} BCE</span>
            </div>
          ))}
          {DH_EVENTS.map((e) => <div key={e.at} className={`dh-ev${e.low ? ' low' : ''}`} style={{ '--at': pct(e.at) }}>{e.label}</div>)}
          <div className="dh-axis" aria-hidden="true">{[1000, 850, 700, 550, 400].map((y) => <span key={y} style={{ '--at': pct(y) }}>{y === 1000 ? '1000 BCE' : y}</span>)}</div>
        </div>
        <p className="small">Julius Wellhausen’s dating (1878), still the textbook one. Many scholars now place J later, some in the exile, and a separate E is debated.</p>
        <h3>How the idea grew</h3>
        <ul className="dh-hist">
          {DH_HISTORY.map(([y, t]) => <li key={y}><span>{y}</span><span>{t}</span></li>)}
        </ul>
      </section>
      )}

      {read && (
      <section id="about-library">
        <h2>Apocryphal books</h2>
        <p>Beside the Bible, Attested has {SHOWN.flatMap((x) => x.books).filter((x) => x.ready).length} of the books Jews and Christians read, in two groups. <b>Handed down</b>: books copied from generation to generation, among them those some Bibles keep and others don’t (Tobit, the Maccabees, Psalm 151), other Jewish books such as 1 Enoch and Jubilees, the writings read in the early church such as the Didache and the Shepherd of Hermas, and gospels and acts outside the New Testament. <b>Lost and found</b>: books gone for centuries and recovered in the last 150 years, from the jar found at Nag Hammadi in 1945 and other finds, with a list of the whole Nag Hammadi library. Choose {phone ? <><b>Apocryphal</b> in the book list</> : <><b>Apocryphal</b> in the book list</>}. Each book opens with where it stands: which churches read it, what survives of it, and why it isn’t in the Bible.</p>
        <p><i>Apocryphal</i> is from the Greek for “hidden.” It isn’t one judgment for every book here: Tobit, Sirach, the Maccabees and others are Scripture to Catholic and Orthodox Christians, who call them deuterocanonical, while Protestants call them the Apocrypha; 1 Enoch is in the Bible of the Ethiopian Orthodox Church.</p>
        <p>Their English comes from older translations that are free to share, each named, with its license, at the foot of the book. Where the Greek survives, as in the Apostolic Fathers, {phone ? 'tapping' : 'hovering over'} a word shows its Greek. In the Gospel of Thomas, a saying that the Gospels also tell carries bars for the Gospels that share it; {phone ? 'tap' : 'select'} them to see the saying beside each, the shared words lit.</p>
        <p className="small">Listen reads these books too. No human recordings of them are free to share, so they are read by a computer voice, made with Kokoro, an open-source speech model (Apache 2.0); names and rare words may be mispronounced. Each book’s sources say so.</p>
      </section>
      )}

      {read && (
      <section id="about-reading-list">
        <h2>Further reading</h2>
        {FURTHER_READING.map((g) => (
          <div key={g.group} className="reading">
            <h3>{g.group}</h3>
            <ul>
              {g.items.map((r) => (
                <li key={r.who + r.what}>
                  <b>{r.who}</b>, {r.url ? <a href={r.url} target="_blank" rel="noopener">{r.what} ↗</a> : <i>{r.what}</i>}
                  <span> {r.why}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
      )}

      <section id="about-suggest">
        <h2>Suggest something</h2>
        <p>
          Spotted a mistake, a manuscript we should include, a scholar worth citing, or a feature you’d like?{' '}
          {SUGGEST_URL
            ? <a href={SUGGEST_URL} target="_blank" rel="noopener">Send a suggestion</a>
            : <span className="soon">The suggestion form is coming soon.</span>}
          {SUGGEST_URL && '. It takes a minute, and an email address is optional.'}
        </p>
      </section>

      {(read || app) && (
      <section id="about-install">
        <h2>Add it to your Home Screen</h2>
        <p>
          Attested works like an app once it’s on your Home Screen: full screen, and chapters you’ve read stay available offline.
          On iPhone or iPad, open it in Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>. On Android, open the browser menu and choose <b>Install app</b> or <b>Add to Home screen</b>.
        </p>
      </section>
      )}

      {(read || app) && (
      <section id="about-open">
        <h2>Free and open</h2>
        <p>
          Attested is free to use, with no ads and no accounts, and it’s meant to stay that way. Its <a href={REPO_URL} target="_blank" rel="noopener">code is public on GitHub ↗</a>, for anyone to read, improve or build on. To see which parts people find
          useful, it counts visits and a few taps anonymously, with no cookies and no personal tracking.
        </p>
        <p>
          It’s meant to work for everyone: it can be used with a keyboard alone or a screen reader, it follows your device’s
          dark mode and reduced-motion settings, and it’s checked against the WCAG 2.1 AA accessibility guidelines. If something
          doesn’t work for you, please <a href={SUGGEST_URL} target="_blank" rel="noopener">let us know ↗</a>.
        </p>
        <p>
          Everything here is built from public-domain and openly licensed material: the Berean Standard Bible and its Hebrew and Greek,
          the Center for New Testament Restoration’s transcriptions and STEPBible’s lexicons, listed under Sources below. The manuscript data
          Attested produces is shared under the same open license, CC BY-SA 4.0.
        </p>
        <p>
          It was built with the help of AI, which wrote much of the code and drafted some of the explanations. Where Attested
          summarizes what scholars think, it says so and names the works, so you can read them yourself and judge. Mistakes are
          possible: if you find one, please <a href={SUGGEST_URL} target="_blank" rel="noopener">send feedback</a>.
        </p>
      </section>
      )}

      {(read || app) && (
      <section id="about-sources">
        <h2>Sources and license</h2>
        <FullSources />
      </section>
      )}

      {(read || app) && (
      <section id="about-name">
        <h2>The name and the logo</h2>
        <div className="about-logo" aria-hidden="true"><Logo variant="mark" height={64} /><Logo className="about-word" height={34} /></div>
        <p><b>Why “Attested”?</b> In textual criticism a reading is attested when manuscripts support it, and scholars call those manuscripts witnesses. “Attest” and “testament” share a Latin root, <i>testis</i>, a witness.</p>
        <p><b>The mark</b> is a Greek capital alpha, Α, the first letter, under a short line. Both come from the manuscripts themselves:</p>
        <ul>
          <li><b>The line</b> is the overline scribes drew above sacred names. They shortened words like God, Lord and Jesus to two or three letters (ΘΣ, ΚΣ, ΙΣ) and marked them with a stroke on top, the same mark you’ll see over those names in the evidence. Here it sits over the alpha, set a little apart from it.</li>
          <li><b>The alpha</b> is drawn in the manner of the great early codices, Sinaiticus and Vaticanus: a modern serif letter with its straight crossbar swapped for the bent, looping one those scribes wrote.</li>
        </ul>
        <p><b>The wordmark</b>, ATTESTED, is set in capitals, as the early manuscripts were written, spaced widely so it stays clear at small sizes. The typeface throughout the logo is EB Garamond, an open-source revival of a sixteenth-century Garamond face, at medium weight. Everything is drawn as outlines rather than typed, so it looks the same everywhere and follows light and dark mode. On a Home Screen it appears as the mark in a dark tile.</p>
        <p>{phone ? <><b>The color</b> of the reader is sapphire, an ink against the parchment of the books.</> : <><b>The colors</b> belong to the two tools: sapphire for Read and deep plum for Parallels, at the same depth so they read as one set of inks against the parchment of the books.</>}{!phone && ' On a computer, the Parallels tab carries the mark its links use in the text: three dots, for Mark (gold), Matthew (blue) and Luke (pink).'}</p>
      </section>
      )}
    </div>
  );
}

// Mark 1:1 “the Son of God”, with its score read from the live data.
function Example() {
  const { data } = useChapter('mark', 1);
  const word = data?.verses[0].words.find((x) => x.g === 'Υἱοῦ');
  return (
    <figure className="example">
      <p className="ex-text">
        This is the beginning of the gospel of Jesus Christ, <span className="ex-mark">the Son of God</span>.
      </p>
      <div className="ex-call">
        <b>Mark 1:1, “the Son of God”{word ? `: ${word.c} / 100` : ''}.</b> Vaticanus, Washingtonianus, Bezae and Alexandrinus
        have these words. The first scribe of Codex Sinaiticus, one of the two oldest complete copies, left them out, and a
        later hand added them. An amulet from about 275–350 that quotes the verse also lacks them. So the words are probably,
        but not certainly, original. <a href={refToUrl({ tool: 'text', book: bookBySlug('mark'), chapter: 1, from: 1, to: 1 })}>See it in the reader</a>.
      </div>
    </figure>
  );
}

const STATUS_HELP = {
  same: 'The manuscript has this word.',
  spelling: 'Same word, spelled differently, as ancient scribes often did.',
  order: 'The word is there, in a different position.',
  form: 'A different grammatical form of the word. Counts half.',
  replaced: 'A different word stands here.',
  omit: 'The manuscript is intact here but the word is missing.',
  unq: 'An early writer quoted the passage but skipped this word. Not counted.',
  lacuna: 'The page is damaged or missing here. Not counted.',
};

// Mark 1:2 “Isaiah”, computed from the live data so the numbers always match the reader.
function WorkedExample({ catalog }) {
  const { data } = useChapter('mark', 1);
  if (!data) return null;
  const word = data.verses[1].words.find((x) => x.g === 'Ἠσαΐᾳ');
  if (!word) return null;
  const rows = catalog.witnesses
    .map((w) => ({ w, st: statusFor(word, w.id).st }))
    .filter((r) => !['lacuna', 'unq'].includes(r.st))
    .sort((a, b) => a.w.mid - b.w.mid);
  const credit = (st) => ({ same: 1, spelling: 1, order: 1, form: 0.5 }[st] ?? 0);
  const forW = rows.reduce((s, r) => s + r.w.wt * credit(r.st), 0);
  const total = rows.reduce((s, r) => s + r.w.wt, 0);
  return (
    <figure className="worked">
      <figcaption>Worked example: Mark 1:2, “Isaiah” (some manuscripts read “the prophets” instead)</figcaption>
      <table>
        <thead><tr><th>Witness</th><th>Reads “Isaiah”?</th><th className="r">Weight</th></tr></thead>
        <tbody>
          {rows.map(({ w, st }) => (
            <tr key={w.id}>
              <td>{w.link ? <a href={w.link} target="_blank" rel="noopener">{w.sig} {w.name}</a> : <>{w.sig} {w.name}</>}</td>
              <td>{credit(st) ? 'Yes' : 'No'}</td>
              <td className="r">{w.wt.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr><td colSpan={2}>In favor {forW.toFixed(2)} ÷ total {total.toFixed(2)}</td><td className="r"><b>{word.c}</b></td></tr>
        </tfoot>
      </table>
    </figure>
  );
}
