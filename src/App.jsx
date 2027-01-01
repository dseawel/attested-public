import { createPortal } from 'react-dom';
import { forwardRef, useCallback, useEffect, useMemo, useRef, useState, useLayoutEffect, useSyncExternalStore } from 'react';
import TopBar from './components/TopBar.jsx';
import { PhoneNav, PhoneToolbar, PlayerFloat } from './components/PhoneChrome.jsx';
import FloatHow from './components/FloatHow.jsx';
import TextBar from './components/TextBar.jsx';
import WriterProfile from './components/WriterProfile.jsx';
import QSource from './components/QSource.jsx';
import GpWhy from './components/GpWhy.jsx';
import GpImprove from './components/GpImprove.jsx';
import { layersIn } from './data/layers.js';
import Priority from './components/Priority.jsx';
import { GOSPELS, orderById, setOf } from './data/gospels.js';
import GpPage from './components/GpPage.jsx';
import TipLayer from './components/TipLayer.jsx';
import IlinToggle from './components/IlinToggle.jsx';
import { useLanguageControl } from './lib/readingLanguage.js';
import { titleTip, titleGloss } from './lib/greekTips.js';
import WordStudy from './components/WordStudy.jsx';
import { neighbor } from './data/order.js';
import ParallelsBar from './components/ParallelsBar.jsx';
import GpHistory from './components/GpHistory.jsx';
import GpSheet from './components/GpSheet.jsx';
import BsbNote from './components/BsbNote.jsx';
import { NoAudio } from './components/AudioPills.jsx';
import { audioBus, subscribeMini, getPlayerClock, subscribeNowPlaying, getNowPlaying, setPlayerMini } from './lib/voice.js';
import { Wave } from './lib/playerShape.jsx';
import Parallels, { takeToBooks, GP_SIZE } from './components/Parallels.jsx';
import Reader from './components/Reader.jsx';
import Pager from './components/Pager.jsx';
import HeadMark from './components/HeadMark.jsx';
import BookName from './components/BookName.jsx';
import Narrator from './components/Narrator.jsx';
import ToTop from './components/ToTop.jsx';
import InstallHint from './components/InstallHint.jsx';
import ShareButton, { Toaster } from './components/ShareButton.jsx';
import { count, countOnce } from './lib/count.js';
import { quote, share, shareUrl, verseText } from './lib/share.js';
import { useMedia } from './hooks/useMedia.js';
import { useScrolledPast, useHasBeen, useSteadyHeader, rootPx } from './hooks/useScrolledPast.js';
import EvidencePanel from './components/EvidencePanel.jsx';
import ConfidenceStrip, { ChapterStats } from './components/ConfidenceStrip.jsx';
import { stripStats } from './lib/chapterStats.js';
import { readingVerse } from './lib/readingVerse.js';
import Timeline from './components/Timeline.jsx';
import ExplainerDialog from './components/ExplainerDialog.jsx';
import PhoneIntro, { introSeen } from './components/PhoneIntro.jsx';
import { aboutScope, ABOUT_TITLE } from './components/About.jsx';
import { useHashRoute, lastPlace, closeExplainer, replaceRoute, noteVerse } from './hooks/useHashRoute.js';
import Thomas from './components/Thomas.jsx';
import LibraryReader from './components/LibraryReader.jsx';
import BookPicker from './components/BookPicker.jsx';
import { libBySlug } from './data/library.js';
import { load } from './hooks/useData.js';
import { raiseKeyboard } from './lib/keyboard.js';
import { useCatalog, useChapter, prefetchChapter, useParallelIndex, useJson } from './hooks/useData.js';
import { usePrefs } from './hooks/usePrefs.js';
import TextSettings, { useTextSettings } from './components/TextSettings.jsx';
import { refLabel, aboutUrl, refToUrl, PATH_MODE } from './lib/reference.js';
import { passagesFor } from './lib/parallels.js';
import { hasAudioFor, bookBySlug, chapterLabel, fullName, greekName, isOT, verseLabel } from './data/books.js';
import { traditionsIn } from './data/traditions.js';
import { sourcesIn } from './data/sourcesIn.js';
import { lensMap } from './data/sources.js';
import TraditionsPanel from './components/TraditionsPanel.jsx';
import { setPronunciation } from './lib/pronounce.js';
import { PHONE } from './lib/phone.js';
import { useOriginalReset } from './lib/readingLanguage.js';
import Loader from './components/Loader.jsx';
import LangSeg from './components/LangSeg.jsx';
import BsbLink from './components/BsbLink.jsx';

const isPhone = () => matchMedia('(max-width: 980px)').matches;

// Where you are, coarsely: a chapter, a Gospel passage, a book of the library.
function placeOf(r) {
  const tool = r.tool ?? 'text';
  if (tool === 'text') return `${r.book?.slug}:${r.chapter}`;
  if (tool === 'parallels') return `${r.passage}:${r.profile ?? ''}:${r.q ?? ''}:${r.first ?? ''}:${r.why ?? ''}:${r.improve ?? ''}:${r.thomas ?? ''}:${r.history ?? ''}:${r.bsb ?? ''}`;
  return `${r.lib ?? ''}:${r.chapter ?? ''}`;
}

export default function App() {
  const [route, go] = useHashRoute();
  const [prefs, setPrefs] = usePrefs();
  useTextSettings(prefs);
  const allWitnesses = useCatalog();
  const { book, chapter: chNum } = route;
  // The witnesses for this book: the catalog covers the whole New Testament.
  const catalog = useMemo(() => {
    if (!allWitnesses.data) return allWitnesses;
    const slug = route.tool === 'parallels' ? 'mark' : (book?.slug ?? 'mark');
    return { ...allWitnesses, data: { ...allWitnesses.data, witnesses: allWitnesses.data.witnesses.filter((w) => !w.books || w.books.includes(slug)) } };
  }, [allWitnesses, book?.slug, route.tool]);
  const isText = route.tool === 'text' || (!route.tool && !!route.book);
  const isPar = route.tool === 'parallels';
  // Gospel Parallels lays two or three Gospels side by side, so it needs a wide screen:
  // a tablet, a computer, or a large phone turned sideways.
  setPronunciation(prefs.pron); // tooltips and the evidence panel spell Greek out this way
  const wide = useMedia('(min-width: 700px)');
  const phoneUI = useMedia(PHONE);
  // Phones, first visit: a three-card welcome (once).
  const [intro, setIntro] = useState(() => !introSeen());
  // Wide, tall screens read the Gospels as whole-book scrolls, which stay mounted from passage to passage.
  const tallWide = useMedia('(min-width: 700px) and (min-height: 521px)');
  // Once you scroll, the tool bar folds to one line of small text (its chevron opens it again).
  // Same thresholds as each tool's own header, so the two fold together.
  // In the reader it stays folded across chapters until you scroll back to the top yourself (useScrolledPast).
  const scrolledText = useScrolledPast(90, 30, { sticky: true });
  const scrolledPar = useScrolledPast(120);
  // Parallels never folds: its header stays as it is, and the books fill the window under it.
  const barScrolled = isText ? scrolledText : isPar ? false : scrolledPar;
  const [barOpen, setBarOpen] = useState(false);
  useEffect(() => { if (!barScrolled) setBarOpen(false); }, [barScrolled]);
  const barFolded = wide && barScrolled && !barOpen;
  // Clicking a value in the folded bar unfolds it and opens that control (its menu or picker).
  const [openTarget, setOpenTarget] = useState(null);
  const unfold = useCallback((target) => { setBarOpen(true); setOpenTarget(target ?? null); }, []);
  useEffect(() => {
    if (barFolded || !openTarget) return;
    const el = document.getElementById(openTarget);
    setOpenTarget(null);
    if (!el) return;
    el.focus();
    try { el.showPicker?.(); } catch { /* some browsers only open menus on a direct click */ }
  }, [barFolded, openTarget]);
  const chapter = useChapter(!isText ? null : book?.slug, chNum);
  // More (under the chapter heading) is about this chapter: it closes when you turn to another.
  const chapterKey = `${book?.slug}-${chNum}`;
  const lastChapter = useRef(null); // null: a fresh visit starts closed too
  useEffect(() => {
    if (lastChapter.current === chapterKey) return;
    lastChapter.current = chapterKey;
    if (prefs.details) setPrefs({ details: false });
  }, [chapterKey]); // eslint-disable-line react-hooks/exhaustive-deps
  // Phones: a Parallels address opens the reader with a note (useHashRoute), at the passage's chapter in the
  // writer's Gospel (or book).
  const [notice, setNotice] = useState(null);
  const [noticeRef, setNoticeRef] = useState(null);
  const noticeUrl = useRef('');
  const noticeAt = useRef(null); // the chapter the note opened on: reading on past it dismisses the note
  useEffect(() => {
    if (!route.notice) return;
    noticeUrl.current = location.href;
    setNotice(route.notice);
    setNoticeRef(null);
    const n = route.noticePassage;
    const kings = /^k/.test(n ?? '');
    const done = (ref) => { setNoticeRef(ref); noticeAt.current = null; replaceRoute(ref ?? lastPlace('text')); };
    if (route.notice !== 'parallels' || !n) { done(null); return; }
    load(`${kings ? 'parallels-ot' : 'parallels'}/index.json`).then((idx) => {
      const p = idx.passages.find((x) => x.n === n);
      const g = (route.noticeWriter && p?.span?.[route.noticeWriter]) ? route.noticeWriter : Object.keys(p?.span ?? {})[0];
      const sp = p?.span?.[g];
      if (!sp) return done(null);
      const OT = ['1-samuel', '2-samuel', '1-kings', '2-kings', '1-chronicles', '2-chronicles'];
      const slug = kings ? OT[Math.floor(sp[0] / 1000)] : { mt: 'matthew', mk: 'mark', lk: 'luke' }[g];
      const b = bookBySlug(slug);
      done(b ? { tool: 'text', book: b, chapter: kings ? sp[0] % 1000 : sp[0], from: sp[1], to: sp[2] === sp[0] ? sp[3] : null } : null);
    }, () => done(null));
  }, [route.notice, route.noticePassage]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!notice || route.notice) return;
    if (noticeAt.current == null) noticeAt.current = chapterKey;
    else if (noticeAt.current !== chapterKey) setNotice(null);
  }, [chapterKey, notice, route.notice]);
  const GP_OF = { mark: 'mk', matthew: 'mt', luke: 'lk' };
  // Parallels compares the Gospels, or Kings & Chronicles: the passage (or writer) in the address says which.
  const pset = setOf(route.passage, route.writer, prefs.pset);
  useEffect(() => { document.documentElement.dataset.pset = pset.id; }, [pset.id]);
  const parDir = route.tool === 'parallels' ? pset.dir : 'parallels';
  const parLoad = useParallelIndex(route.tool === 'parallels' || (isText && !!GP_OF[book?.slug]), parDir);
  // While the other set's list loads, the last one is kept: don't hand it out as this set's.
  const parIndex = { ...parLoad, data: parLoad.path === `${parDir}/index.json` ? parLoad.data : null };
  const writer = route.writer ?? (pset.id === 'kings' ? prefs.kwriter ?? 'ch' : prefs.pwriter ?? 'lk');
  const passageId = route.tool === 'parallels' ? (route.passage ?? defaultPassage(parIndex.data, writer, pset.home)) : null;
  const scrollDesk = tallWide;
  // Where the × on a Go deeper page returns: the passage you were reading.
  const gpBack = passageId ? { href: refToUrl({ tool: 'parallels', passage: passageId, writer }),
    label: parIndex.data?.passages.find((x) => x.n === passageId)?.title ?? 'the passage' } : null;
  // One of the ? menu's pages (or a writer's choices) is open over the desk.
  // Parallels' text size: kept while you're here, back to its usual size on the next visit.
  const [gpSize, setGpSize] = useState(GP_SIZE);
  const gpSub = route.tool === 'parallels' && !!(route.why || route.improve || route.thomas || route.bsb || route.history || route.q || route.first || route.profile);
  const data = chapter.data;

  // selection: { vi, ci } (English phrase) | { vi, gi } (Greek word) | { omitted: verseNumber }
  const [selection, setSelection] = useState(null);
  // The audio reader (Bob Souer's BSB narration, every book).
  const [listening, setListening] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [playVerse, setPlayVerse] = useState(null); // the verse being read aloud, for the evidence panel's button
  const [seek, setSeek] = useState(null); // { v, n }: ask the player to start at verse v
  const [verseMenu, setVerseMenu] = useState(null); // { v, x, y }: the menu by a tapped verse number
  const hasAudio = isText && hasAudioFor(book, route.chapter ?? 1);
  // Leaving the New Testament tab stops the audio and closes the player; where it stopped is kept,
  // so Listen on the same chapter picks up there.
  // It's kept between visits too, so a return visit's Listen picks up where the audio stopped.
  const stoppedAt = useRef((() => { try { return JSON.parse(localStorage.getItem('attested:audio-stop') || 'null'); } catch { return null; } })()); // { slug, chapter, t }
  const noteStop = (v) => { stoppedAt.current = v; try { localStorage.setItem('attested:audio-stop', JSON.stringify(v)); } catch { /* this visit only */ } };
  useEffect(() => {
    if (!isText && listening) { setListening(false); setPlaying(false); }
  }, [isText]); // eslint-disable-line react-hooks/exhaustive-deps
  // Audio carried over from another book (the player was playing when you opened this one): start this chapter from
  // the top, or say there's no audio for it yet, where the player would be.
  const [noAudio, setNoAudio] = useState(null);
  useEffect(() => {
    if (!isText || !book) return;
    if (!listening && audioBus.take()) { if (hasAudio) setListening(true); else setNoAudio(chapterLabel(book, route.chapter ?? 1)); }
    else if (listening && !hasAudio) setNoAudio(chapterLabel(book, route.chapter ?? 1));
  }, [isText, book?.slug, route.chapter]); // eslint-disable-line react-hooks/exhaustive-deps
  const panelOpen = selection != null;

  // The word to open once its chapter loads (from a word study).
  const pendingStop = useRef(null);
  const stopSelection = useCallback((d, st) => {
    const vi = d.verses.findIndex((v) => v.v === st.v);
    if (vi < 0) return null;
    const chunks = d.verses[vi].chunks ?? [];
    const ci = Math.max(0, chunks.findIndex((c) => c.m === st.gi || c.g?.includes(st.gi)));
    if (prefs.lang === 'gr') return { vi, gi: st.gi };
    return { vi, ci };
  }, [prefs.lang]);
  // Open a verse with one Greek word selected (from a word study).
  const openWord = useCallback((slug, c, v, gi) => {
    const st = { book: slug, c, v, gi };
    if (data && book?.slug === slug && chNum === c) setSelection(stopSelection(data, st));
    else pendingStop.current = st;
    go({ tool: 'text', book: bookBySlug(slug), chapter: c, from: v, to: v });
  }, [data, book, chNum, go, stopSelection]);
  // A new chapter starts as a plain reading page. Switching language keeps the evidence open:
  // the selected English phrase becomes its main Greek word, and a Greek word its English phrase.
  const seenData = useRef(data);
  useEffect(() => {
    const sameChapter = seenData.current === data;
    seenData.current = data;
    if (sameChapter && data) {
      setSelection((sel) => {
        if (!sel || sel.omitted || sel.quote) return sel;
        const v = data.verses[sel.vi];
        if (!v?.chunks) return null;
        if (prefs.lang === 'gr' && sel.ci != null) return { vi: sel.vi, gi: v.chunks[sel.ci]?.m ?? 0 };
        if (prefs.lang !== 'gr' && sel.gi != null) {
          const ci = v.chunks.findIndex((c) => c.m === sel.gi || c.g?.includes(sel.gi));
          return ci >= 0 ? { vi: sel.vi, ci } : null;
        }
        return sel;
      });
      return;
    }
    const st = pendingStop.current;
    if (st && data && book?.slug === st.book && data.chapter === st.c) {
      pendingStop.current = null;
      setSelection(stopSelection(data, st));
      return;
    }
    setSelection(null);
    if (!data || !book) return;
    if (chNum > 1) prefetchChapter(book.slug, chNum - 1);
    if (chNum < book.chapters) prefetchChapter(book.slug, chNum + 1);
  }, [data, prefs.lang]); // eslint-disable-line react-hooks/exhaustive-deps

  // A new chapter or passage starts at the top (verse 1), unless the link points at a verse.
  useEffect(() => {
    const toDesk = route.tool === 'parallels' && passageId && takeToBooks();
    // The whole-Gospel scrolls change passage in place: the page stays where it is.
    if (route.tool === 'parallels' && document.querySelector('.desk.scrolls')) return;
    if (toDesk) {
      // From the buttons under the columns: land on the new passage's columns, just under the pinned headers.
      window.scrollTo({ top: 0, behavior: 'instant' });
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const el = [...document.querySelectorAll('.par-tabs, .desk')].find((e) => e.offsetParent);
        const head = document.querySelector('.par-head');
        if (!el) return;
        const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 0;
        window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + scrollY - top - 72), behavior: 'instant' });
        // The passage header shrinks once scrolled; then line the columns up right under it.
        setTimeout(() => {
          // (On short screens the passage header isn't pinned; then just clear the top bar.)
          const hb = head ? head.getBoundingClientRect().bottom : 0;
          const under = hb > 0 ? hb : top;
          window.scrollBy({ top: el.getBoundingClientRect().top - under - 10, behavior: 'instant' });
        }, 260);
      }));
      return;
    }
    if (!route.from) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [book?.slug, chNum, passageId, route.tool, route.word, route.profile, route.q, route.first, route.why, route.improve, route.thomas, route.history, route.bsb]); // eslint-disable-line react-hooks/exhaustive-deps

  // A return visit opens at the verse you were reading (no highlight: just the place).
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current || !data || !route.resume) return;
    resumed.current = true;
    requestAnimationFrame(() => {
      const el = document.querySelector(`.text [data-v="${route.resume}"]`);
      if (!el) return;
      const head = document.querySelector('.ch-head');
      const under = Math.max(head && /sticky|fixed/.test(getComputedStyle(head).position) ? head.getBoundingClientRect().bottom : 0,
        parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 0);
      window.scrollBy({ top: el.getBoundingClientRect().top - under - 16, behavior: 'instant' });
    });
  }, [data, route.resume]);
  // As you read, note the verse at the top of the screen, for the next visit.
  useEffect(() => {
    if (!isText || !book || !data) return undefined;
    let t = 0;
    const note = () => { clearTimeout(t); t = setTimeout(() => noteVerse(book.slug, chNum, scrollY < 80 ? 1 : readingVerse()), 600); };
    addEventListener('scroll', note, { passive: true });
    return () => { clearTimeout(t); removeEventListener('scroll', note); };
  }, [isText, book?.slug, chNum, data]); // eslint-disable-line react-hooks/exhaustive-deps

  // A shared link can open one word's evidence: /mark/8/34?w=12. A link to a verse the BSB leaves out
  // (like John 5:4) opens what the manuscripts show there, since the text itself has nothing to read.
  const opened = useRef(false);
  const openedOmit = useRef(null);
  useEffect(() => {
    if (!data || !route.from) return;
    const vi = data.verses.findIndex((v) => v.v === route.from);
    if (vi < 0) return;
    const key = `${data.book}-${data.chapter}-${route.from}`;
    if (data.verses[vi].omitted && openedOmit.current !== key) { openedOmit.current = key; setSelection({ omitted: route.from }); return; }
    if (opened.current) return;
    opened.current = true;
    const q = new URLSearchParams(location.search);
    if (q.has('w')) setSelection({ vi, ci: Number(q.get('w')) });
    else if (q.has('g')) { setPrefs({ lang: 'gr' }); setSelection({ vi, gi: Number(q.get('g')) }); }
  }, [data, route.from]); // eslint-disable-line react-hooks/exhaustive-deps

  // Tapping a verse number opens a small menu: share the verse, or listen from there.
  useEffect(() => {
    if (!isText) return undefined;
    const onClick = (e) => {
      const vn = e.target.closest?.('.text .vn');
      if (!vn) { if (!e.target.closest?.('.verse-menu')) setVerseMenu(null); return; }
      const r = vn.getBoundingClientRect();
      setVerseMenu({ v: Number(vn.id.slice(1)), x: r.left, y: r.bottom, sy: scrollY });
    };
    // Scrolling away closes it (a nudge of a few pixels doesn't).
    const onScroll = () => setVerseMenu((m) => (m && Math.abs(scrollY - m.sy) > 40 ? null : m));
    document.addEventListener('click', onClick);
    addEventListener('scroll', onScroll, { passive: true });
    return () => { document.removeEventListener('click', onClick); removeEventListener('scroll', onScroll); };
  }, [isText]);

  // Old Testament quotations, for every chapter (one small file, loaded with the first chapter).
  const quotations = useJson(isText ? 'quotations.json' : null).data;
  const quotes = book && quotations ? quotations.quotes[`${book.slug}-${chNum}`] : null;

  // Computers: opening or closing the evidence panel narrows or widens the text column, and the chapter reflows.
  // Keep the selected word where it was on screen: note its place just before, scroll by the shift just after.
  const openSel = useRef(null);
  useEffect(() => { openSel.current = selection; }, [selection]);
  const anchor = useRef(null);
  const holdWord = useCallback((sel) => {
    if (!sel || sel.vi == null || matchMedia('(max-width: 980px)').matches) return;
    const key = sel.gi != null ? `[data-gi="${sel.gi}"]` : sel.ci != null ? `[data-ci="${sel.ci}"]` : '';
    const el = document.querySelector(`.text [data-vi="${sel.vi}"]${key}`);
    if (el) anchor.current = { el, top: el.getBoundingClientRect().top };
  }, []);
  useLayoutEffect(() => {
    const a = anchor.current;
    anchor.current = null;
    if (!a || !a.el.isConnected) return;
    const shift = a.el.getBoundingClientRect().top - a.top;
    if (Math.abs(shift) > 1) scrollBy({ top: shift, behavior: 'instant' });
  }, [panelOpen]);

  const select = useCallback((s) => { if (s?.ci != null || s?.gi != null) count('word'); if (!openSel.current) holdWord(s); setSelection(s); }, [holdWord]);
  const selectOmitted = useCallback((v) => setSelection({ omitted: v }), []);
  const close = useCallback(() => { holdWord(openSel.current); setSelection(null); }, [holdWord]);

  // Phones: the evidence sheet rises over the lower part of the screen. Keep the tapped word in view above it.
  useEffect(() => {
    if (!selection || selection.vi == null || !matchMedia('(max-width: 980px)').matches) return undefined;
    const key = selection.gi != null ? `[data-gi="${selection.gi}"]` : selection.ci != null ? `[data-ci="${selection.ci}"]` : '';
    const t = setTimeout(() => {
      const el = document.querySelector(`.text [data-vi="${selection.vi}"]${key}`);
      const sheet = document.querySelector('.panel.open');
      if (!el || !sheet) return;
      const r = el.getBoundingClientRect();
      const head = [...document.querySelectorAll('header, .ch-head')].filter((e) => /sticky|fixed/.test(getComputedStyle(e).position))
        .reduce((m, e) => Math.max(m, e.getBoundingClientRect().bottom), 0);
      const bottom = sheet.getBoundingClientRect().top;
      if (r.top >= head + 8 && r.bottom <= bottom - 12) return;
      // Put it a third of the way down the space between the header and the sheet.
      scrollBy({ top: r.top - (head + (bottom - head) / 3), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }, 320);
    return () => clearTimeout(t);
  }, [selection]);

  // ← / → step through words once one is selected.
  useEffect(() => {
    const onKey = (e) => {
      if (!data || !selection || selection.omitted || selection.quote || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      if (e.target.closest?.('input, select, textarea')) return;
      const next = step(data, selection, e.key === 'ArrowRight' ? 1 : -1);
      if (!next) return;
      e.preventDefault();
      setSelection(next);
      const key = next.gi != null ? `[data-gi="${next.gi}"]` : `[data-ci="${next.ci}"]`;
      const el = document.querySelector(`[data-vi="${next.vi}"]${key}`);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: 'nearest' });
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [data, selection]);

  // The chapter before or after this one, crossing books in the reader's chosen order.
  // Listen, for the chapter header and (on phones) the bottom toolbar.
  const listenCtl = isText && book && hasAudio ? { on: listening, playing, toggle: () => {
    if (!listening) {
      // Start where they're reading. At the top of the chapter, pick up where the audio last stopped, or start.
      const here = readingVerse();
      const at = stoppedAt.current;
      setSeek(here ? { v: here, n: Date.now() }
        : at && at.slug === book.slug && at.chapter === chNum ? { t: at.t, n: Date.now() } : null);
    }
    setListening((l) => !l);
  } } : null;
  // Phones, in the readers: iOS's navigation bar and bottom toolbar (PhoneChrome) in place of the top bar.
  // Phones, upright or sideways: Parallels needs more room than a phone has (sideways, its columns overlap), so its
  // address takes you back to where you were reading; on phones the Gospels are compared from the reader itself.
  useEffect(() => {
    if (!isPar || !phoneUI) return;
    const last = lastPlace('text');
    const url = refToUrl({ tool: 'text', book: last.book ?? bookBySlug('mark'), chapter: last.chapter ?? 1 });
    if (PATH_MODE) { history.replaceState(null, '', url); dispatchEvent(new PopStateEvent('popstate')); } else location.replace(url.startsWith('#') ? url : `#${url}`);
  }, [isPar, phoneUI]); // eslint-disable-line react-hooks/exhaustive-deps
  // The Nag Hammadi texts have no page of their own: that address opens the books menu, over where you were reading.
  useEffect(() => {
    if (route.tool !== 'library' || route.lib !== 'nag-hammadi') return;
    const url = refToUrl({ tool: 'text', book: book ?? bookBySlug('mark'), chapter: book ? chNum : 1 });
    if (PATH_MODE) { history.replaceState(null, '', url); dispatchEvent(new PopStateEvent('popstate')); } else location.replace(url.startsWith('#') ? url : `#${url}`);
    setTimeout(() => dispatchEvent(new Event('attested:books')), 300);
  }, [route.tool, route.lib]); // eslint-disable-line react-hooks/exhaustive-deps
  useOriginalReset(isText && book ? (isOT(book) ? 'he' : 'grc') : null, prefs.lang === 'gr', () => setPrefs({ lang: 'en' }));
  // Counted once per visit each (lib/count.js). On phones a Parallels address opens the reader, so it isn't one.
  useEffect(() => { if (isPar) { if (!phoneUI) countOnce('parallels'); } else if (isText && book) countOnce('read'); }, [isPar, isText, phoneUI, !!book]); // eslint-disable-line react-hooks/exhaustive-deps
  const phoneReader = phoneUI && ((isText && !route.word && !!book) || (route.tool === 'library' && route.lib !== 'nag-hammadi'));
  const chapterStep = (dir) => {
    if (!book) return null;
    const n = neighbor(book, chNum, dir, 'canon'); // Bible order always: written order is a page, not a setting
    return n ? { label: chapterLabel(n.book, n.chapter), book: n.book, chapter: n.chapter, go: () => go({ tool: 'text', ...n }) } : null;
  };

  const title = route.about ? `${phoneUI ? 'How Attested works' : ABOUT_TITLE[aboutScope(route.anchor)]} · Attested`
    : route.word ? `Word study: Strong’s ${/^H/.test(route.word) ? route.word : `G${route.word}`} · Attested`
    : isText ? `${refLabel({ book, chapter: chNum })}${fullName(book) !== book.name ? ` (${fullName(book)})` : ''} · Attested` // "Mark 1 (Gospel of Mark)", but just "Genesis 1"
    : route.tool === 'library' ? `${libBySlug(route.lib)?.name ?? (route.lib === 'nag-hammadi' ? 'The Nag Hammadi library' : 'Apocryphal books')}${libBySlug(route.lib)?.unit === 'sayings' || !(libBySlug(route.lib)?.n > 1) ? '' : ` ${route.chapter ?? 1}`} · Apocryphal books · Attested`
    : isPar && route.q ? 'What about Q? · Parallels · Attested'
    : isPar && route.thomas ? 'Thomas and the Gospels · Parallels · Attested'
    : isPar && route.history ? 'Seeing the Gospels side by side · Parallels · Attested'
    : isPar && route.bsb ? 'The Berean Standard Bible · Parallels · Attested'
    : isPar && route.first ? 'Which Gospel came first? · Parallels · Attested'
    : isPar && route.why ? 'Why does copying matter? · Parallels · Attested'
    : route.profile ? `Choices across the Gospel of ${{ mk: 'Mark', mt: 'Matthew', lk: 'Luke' }[route.profile]} · Parallels · Attested`
    : pset.id === 'kings' ? `${parIndex.data?.passages.find((p) => p.n === passageId)?.title ?? 'Kings & Chronicles'} · Kings & Chronicles · Parallels · Attested`
    : `${parIndex.data?.passages.find((p) => p.n === passageId)?.title ?? 'The Gospels'} · The Gospels · Parallels · Attested`;
  const closeAbout = useCallback(() => closeExplainer(route.tool ?? 'text'), [route.tool]);
  useEffect(() => { document.title = title; }, [title]);

  // Jumping between tools (reader, Parallels, library) by a link in the page (not the header's tool
  // switcher, and not the browser's own back button): remember where you were, so the
  // place you land offers the way back. From the reader, that's the verse the link sat in (or the one you
  // were reading). Following the way back clears it, rather than offering a way forward again.
  const [cameFrom, setCameFrom] = useState(null);
  // In the reader the way back sits at the top right: under the chapter's heading and its controls while they're
  // on screen, then just under the header once they've scrolled away.
  const cfRef = useRef(null);
  useEffect(() => {
    const el = cfRef.current;
    if (!el || !isText) return undefined;
    let raf = 0;
    const place = () => {
      raf = 0;
      const head = document.querySelector('.ch-head')?.getBoundingClientRect().bottom ?? 0;
      const top = Math.max(rootPx('--top'), head);
      el.style.setProperty('--cf-top', `${Math.round(top + 12)}px`);
    };
    const soon = () => { if (!raf) raf = requestAnimationFrame(place); };
    place();
    addEventListener('scroll', soon, { passive: true });
    addEventListener('resize', soon);
    return () => { removeEventListener('scroll', soon); removeEventListener('resize', soon); cancelAnimationFrame(raf); };
  }, [cameFrom, isText]);
  const here = useRef(null);
  const tappedVerse = useRef(null);
  const viaBack = useRef(false);
  const viaLink = useRef(false);
  useEffect(() => {
    const onClick = (e) => {
      const a = e.target.closest?.('a[href]');
      if (!a) return;
      viaLink.current = !a.closest('.toprow, .came-from');
      if (!isText) return;
      const vEl = a.closest('[data-v]');
      tappedVerse.current = vEl ? Number(vEl.getAttribute('data-v')) : readingVerse();
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [isText]);
  useEffect(() => {
    if (route.about) return; // How it works opens over the page: not a move
    const tool = route.tool ?? 'text';
    const prev = here.current;
    const place = placeOf(route);
    if (prev && prev.tool === tool && prev.place !== place) setCameFrom(null); // moved on: the way back no longer applies
    if (prev && prev.tool !== tool) {
      if (viaBack.current || !viaLink.current) setCameFrom(null);
      else if (prev.tool === 'text' && prev.book) {
        const v = tappedVerse.current;
        setCameFrom({ href: refToUrl({ tool: 'text', book: prev.book, chapter: prev.chapter, ...(v ? { from: v, to: v } : {}) }), label: `${chapterLabel(prev.book, prev.chapter)}${v ? `:${v}` : ''}` });
      } else setCameFrom({ href: prev.href, label: prev.label });
      viaBack.current = false;
      tappedVerse.current = null;
    }
    viaLink.current = false;
    here.current = { tool, place, href: refToUrl(route), label: title.replace(/ · Attested$/, '').replace(/ \(.*\)$/, ''), book: isText ? book : null, chapter: chNum };
  }, [route, title]); // eslint-disable-line react-hooks/exhaustive-deps

  if (catalog.error) return <Failure what="the manuscript list" />;

  return (
    <>
      {phoneReader && (
        <PhoneNav prefs={prefs} setPrefs={setPrefs} translation={route.tool !== 'library' && (prefs.lang !== 'gr' || (book && isOT(book))) ? aboutUrl('bsb') : null}
          title={route.tool === 'library' ? libTitle(route) : chapterLabel(book, chNum)} />
      )}
      <TopBar route={route} compact={barFolded} reader={isText && !route.word} onParallels={() => {
        // Opening Gospel Parallels from its tab: author the last Gospel in the chosen order that tells the passage
        // you'll land on, so every column is open. The order itself stays as you set it.
        const last = lastPlace('parallels')?.passage;
        if (setOf(last, null, prefs.pset).id === 'kings') return; // Kings & Chronicles keeps its own writer
        const seq = orderById(prefs.porder).order;
        const p = parIndex.data?.passages.find((x) => x.n === last);
        setPrefs({ pwriter: (p && [...seq].reverse().find((g) => p.refs[g])) || seq.at(-1) });
      }}>
        {route.tool === 'library'
          ? <><nav className="nav" aria-label="Choose a book"><BookPicker book={book ?? lastPlace('text').book} lib={libBySlug(route.lib)} chapter={route.chapter ?? 1} go={go} /><div id="bar-lang" className="bar-lang" /></nav><div id="bar-reading" className="bar-reading" /></>
          : isText
          ? <TextBar route={route} go={go} order={prefs.border} setOrder={(border) => setPrefs({ border })} folded={barFolded}
            interlinear={prefs.lang === 'gr' ? !!prefs.interlinear : null} setInterlinear={(interlinear) => setPrefs({ interlinear })} />
          : !wide ? null
          : <ParallelsBar route={route} go={go} prefs={prefs} setPrefs={setPrefs} index={parIndex.data} writer={writer} passageId={passageId} pset={pset}
            folded={barFolded} />}
      </TopBar>
      <TipLayer />
      {/* The round ? at the corner: Read's own explainer in the reader, the general one (About Attested) elsewhere. */}
      {/* Not in Parallels, whose ? menu in the header holds its help and the feedback link. */}
      {!isPar && <FloatHow section={isText || route.tool === 'library' ? undefined : 'app'} />}
      {notice && isText && (
        <div className="phone-note" role="status">
          <span>Parallels is made for a larger screen.{noticeRef ? ' Here’s the passage.' : ''}</span>
          <button type="button" onClick={() => { navigator.clipboard?.writeText(noticeUrl.current); setNotice(null); }}>Copy link</button>
          <button type="button" className="pn-x" aria-label="Dismiss" onClick={() => setNotice(null)}>✕</button>
        </div>
      )}
      {phoneUI && intro && !route.about && <PhoneIntro onDone={() => setIntro(false)} />}
      {route.about && catalog.data && <ExplainerDialog catalog={catalog.data} book={book} anchor={route.anchor} onClose={closeAbout} />}
      {route.tool === 'library' && route.lib === 'nag-hammadi' ? null : route.tool === 'library' ? (
        <LibraryReader route={route} go={go} prefs={prefs} setPrefs={setPrefs} />
      ) : isText && route.word ? (
        <WordStudy n={route.word} onOpen={openWord}
          back={book ? { href: refToUrl({ tool: 'text', book, chapter: chNum }), label: chapterLabel(book, chNum) } : null} />
      ) : isPar ? (
        !wide ? <NeedsWide go={go} /> : <>
          <main id="main" className="par-wrap">
            {parIndex.error && <Failure what="the list of parallels" />}
            {parIndex.data
              ? <Parallels key={scrollDesk ? `${pset.id}-${writer}` : `${passageId}-${writer}`} index={parIndex.data} passageId={passageId} writer={writer} prefs={prefs} setPrefs={setPrefs} go={go} pset={pset} onFind={() => unfold('passage-picker')} size={gpSize} setSize={setGpSize} />
              : !parIndex.error && <Loader label="Loading Parallels" />}
          </main>
          {/* The ? menu's pages open in a sheet over the desk, which stays as it was underneath. */}
          {gpSub && (
            <GpSheet back={gpBack} onClose={() => go({ tool: 'parallels', passage: passageId, writer })}>
              {route.why ? (
        <GpPage id="why-h" title="Why does copying matter?" back={gpBack}
          share={{ title: 'Why does copying matter? · Attested', text: 'Matthew, Mark and Luke share whole sentences, word for word in the Greek. What that means, what they left out, and why they changed the rest:', url: shareUrl({ tool: 'parallels', why: true }) }}>
          <GpWhy />
        </GpPage>
      ) : route.improve ? (
        <GpPage id="improve-h" title="Help improve Parallels" back={gpBack}
          share={{ title: 'Help improve Parallels · Attested', text: 'An invitation to people who know the Greek text of Matthew, Mark and Luke:', url: shareUrl({ tool: 'parallels', improve: true }) }}>
          <GpImprove />
        </GpPage>
      ) : route.thomas ? (
        <GpPage id="thomas-h" title="Thomas and the Gospels" back={gpBack}
          share={{ title: 'Thomas and the Gospels · Attested', text: 'The Gospel of Thomas, found in Egypt in 1945: 114 sayings of Jesus, side by side with the Gospels’ versions:', url: shareUrl({ tool: 'parallels', thomas: true }) }}>
          <Thomas />
        </GpPage>
      ) : route.bsb ? (
        <GpPage id="bsb-h" title="The Berean Standard Bible" back={gpBack}>
          <div className="gp-bsb"><BsbNote heading={false} parallels /></div>
        </GpPage>
      ) : route.history ? (
        <GpPage id="history-h" title="Seeing the Gospels side by side" back={gpBack}
          share={{ title: 'Seeing the Gospels side by side · Attested', text: 'From Tatian’s blended Gospel to Ammonius’s first columns, Eusebius’s tables, Griesbach’s synopsis and Throckmorton’s Gospel Parallels: who noticed, and what they made of it.', url: shareUrl({ tool: 'parallels', history: true }) }}>
          <GpHistory />
        </GpPage>
      ) : route.q ? (
        <GpPage id="q-h" title="What about Q?" back={gpBack}
          share={{ title: 'What about Q? · Attested', text: 'Did Matthew and Luke share a lost source, or did Luke copy Matthew? The evidence for and against Q, measured in the Greek:', url: shareUrl({ tool: 'parallels', q: true }) }}>
          <QSource heading={false} />
        </GpPage>
      ) : route.first ? (
        <GpPage id="first-h" title="Which Gospel came first?" back={gpBack}
          share={{ title: 'Which Gospel came first? · Attested', text: 'Mark first, Matthew first or Luke first? The orders scholars have proposed for the first three Gospels, and why:', url: shareUrl({ tool: 'parallels', first: true }) }}>
          <Priority heading={false} current={prefs.porder}
            onTry={(porder) => {
              // Like the order selector: you author the Gospel written last in the new order.
              const last = orderById(porder).order.at(-1);
              setPrefs({ porder, pwriter: last });
              const here = parIndex.data?.passages.find((x) => x.n === passageId);
              go({ tool: 'parallels', passage: here?.refs[last] ? passageId : null, writer: last });
            }} />
        </GpPage>
      ) : route.profile ? (
        <WriterProfile writer={route.profile} index={parIndex.data}
          back={passageId ? { href: refToUrl({ tool: 'parallels', passage: passageId, writer }), label: parIndex.data?.passages.find((x) => x.n === passageId)?.title ?? 'the passage' } : null} />
      ) : null}
            </GpSheet>
          )}
        </>
      ) : (
        <main id="main"
          className={`wrap${panelOpen ? ' with-panel' : ''}`}
          onClick={(e) => {
            // On phones, tapping the text outside any word closes the sheet.
            if (panelOpen && isPhone() && !e.target.closest('.ch, .gk, .omitted, .panel')) close();
          }}
        >
          <div className="main-col">
            <ChapterHead book={book} chNum={chNum} data={data} catalog={catalog.data} prefs={prefs} setPrefs={setPrefs} listen={listenCtl} />
            {chapter.error && <Failure what={chapterLabel(book, chNum)} />}
            {!data && !chapter.error && <Loader className="desk-only" label={`Loading ${chapterLabel(book, chNum)}`} />}
            {/* Phones: while the chapter loads, faint lines where the text will be, shimmering gently. */}
            {!(data && catalog.data) && !chapter.error && (
              <div className="text-skel" role="status" aria-label={`Loading ${chapterLabel(book, chNum)}`}>
                {[96, 88, 93, 72, 98, 85, 90, 60, 94, 81, 97, 70].map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}
              </div>
            )}
            <Pager
              prev={chapterStep(-1)}
              next={chapterStep(1)}
              keys={!selection}
            >
              {data && catalog.data && (
                <Reader
                  chapter={data}
                  slug={book.slug}
                  lang={prefs.lang}
                  interlinear={prefs.interlinear}
                  evidence
                  selection={selection}
                  onSelect={select}
                  onSelectOmitted={selectOmitted}
                  quotes={quotes}
                  layers={prefs.layers ? layersIn(book.slug, chNum) : null}
                  traditions={isOT(book) && prefs.trad !== false ? traditionsIn(book.slug, chNum) : null}
                  sources={isOT(book) && prefs.srcs !== false && sourcesIn(book.slug, chNum) ? { verses: sourcesIn(book.slug, chNum).verses, map: lensMap(!!prefs.dhsplit) } : null}
                  marks={prefs.pdots === false ? null : parallelMarks(parIndex.data, book.slug, chNum, orderById(prefs.porder)?.order)}
                  highlight={route.from ? { from: route.from, to: route.to } : null}
                />
              )}
            </Pager>
            <ChapterNav prev={chapterStep(-1)} next={chapterStep(1)} />
          </div>
          {data && catalog.data && isOT(book) && (
            <TraditionsPanel book={book} chapter={data} selection={selection} open={panelOpen} onClose={close} traditions={traditionsIn(book.slug, chNum)} />
          )}
          {data && catalog.data && !isOT(book) && (
            <EvidencePanel
              book={book}
              chapter={data}
              catalog={catalog.data}
              selection={selection}
              open={panelOpen}
              onClose={close}
              quotes={quotes}
              ot={quotations?.ot}
              pron={prefs.pron}
              setPron={(pron) => setPrefs({ pron, pronChosen: true })}
              listenFrom={phoneUI && hasAudio ? (v) => { setListening(true); setSeek({ v, n: Date.now() }); close(); } : null}
              nowPlaying={listening && playing ? playVerse : null}
            />
          )}
        </main>
      )}
      {verseMenu && isText && data && (
        <VerseMenu
          at={verseMenu}
          book={book}
          chapter={chNum}
          verse={data.verses.find((v) => v.v === verseMenu.v)}
          canListen={hasAudio}
          onListen={() => { setListening(true); setSeek({ v: verseMenu.v, n: Date.now() }); setVerseMenu(null); }}
          onDone={() => setVerseMenu(null)}
        />
      )}
      <Toaster />
      {cameFrom && !route.about && (
        <div ref={cfRef} className={`came-from${isText ? ' cf-read' : ''}`}>
          <a className="cf-link" href={cameFrom.href} onClick={() => { viaBack.current = true; }}><span aria-hidden="true">←</span> Back to {cameFrom.label}</a>
          <button type="button" className="cf-x" aria-label="Dismiss" onClick={() => setCameFrom(null)}>×</button>
        </div>
      )}
      {isText && !route.word && <ToTop />}
      <InstallHint chapterKey={isText && book ? `${book.slug} ${chNum}` : null} quiet={!!selection || listening || !!route.about} />
      {phoneReader && isText && (
        <PhoneToolbar prev={chapterStep(-1)} next={chapterStep(1)} listen={listenCtl}
          share={{ label: `Share ${chapterLabel(book, chNum)}`, get: () => ({ title: `${chapterLabel(book, chNum)} · Attested`, text: `${chapterLabel(book, chNum)}, with the manuscript evidence behind every word:`, url: shareUrl({ tool: 'text', book, chapter: chNum }) }) }} />
      )}
      {noAudio && !(listening && hasAudio) && <NoAudio label={noAudio} onClose={() => setNoAudio(null)} />}
      {listening && hasAudio && <PlayerFloat />}
      {listening && hasAudio && <Narrator book={book} chapter={chNum} go={go} seek={seek} onPlaying={setPlaying} onVerse={setPlayVerse}
        onStop={(t) => noteStop({ slug: book.slug, chapter: chNum, t })} onClose={() => { setListening(false); setPlaying(false); }} />}
    </>
  );
}

// Reading-first: the chapter title and a few quiet controls, pinned under the top bar.
// Once you scroll a little they shrink; the evidence key, strip and timeline below scroll away.
// The one line under the chapter's bar: how much is unanimous, and how early the copies begin.
// The reader's dots: one set at the start of each passage Parallels covers in Matthew, Mark and Luke, showing which
// of the three Gospels have it and linking to it in Parallels.
const GP_WRITER = { mark: 'mk', matthew: 'mt', luke: 'lk' };
const GP_NAME = { mk: 'Mark', mt: 'Matthew', lk: 'Luke' };
function parallelMarks(index, slug, chapter, order = ['mk', 'mt', 'lk']) {
  const g = GP_WRITER[slug];
  if (!g || !index) return null;
  const out = new Map();
  for (const p of index.passages) {
    const sp = p.span?.[g];
    if (!sp || sp[0] !== chapter) continue;
    const others = ['mk', 'mt', 'lk'].filter((x) => x !== g && p.span[x]);
    if (!others.length) continue;
    const mark = { kind: 'parallel', has: { mk: !!p.span.mk, mt: !!p.span.mt, lk: !!p.span.lk }, title: p.title, refs: p.refs ?? {}, self: g,
      label: `Also in ${others.map((x) => GP_NAME[x]).join(' and ')}: open “${p.title}” in Parallels`,
      // Opened from the side of the last Gospel to write it (in the chosen order), so the earlier ones show as its sources.
      href: refToUrl({ tool: 'parallels', passage: p.n, writer: [...(order ?? ['mk', 'mt', 'lk'])].reverse().find((x) => p.span[x]) ?? g }) };
    out.set(sp[1], [mark]);
  }
  return out;
}

// The navigation bar's title for a book of Other writings: its name, and the chapter where it has them.
function libTitle(route) {
  const b = libBySlug(route.lib);
  if (!b) return route.lib === 'nag-hammadi' ? 'The Nag Hammadi library' : 'Apocryphal books';
  return b.unit === 'sayings' || !(b.n > 1) ? b.name : `${b.name} ${route.chapter ?? 1}`;
}

function ChapterSummary({ chapter, catalog }) {
  const s = stripStats(chapter, catalog);
  const ws = [...(catalog?.witnesses ?? [])].sort((a, b) => a.lo - b.lo);
  const earliest = ws.find((w) => w.cls === 1) ?? ws[0];
  return (
    <>
      {Math.round((100 * s.full) / (s.words || 1))}% of words read the same in every early copy
      {earliest && <> · earliest copy {earliest.date}</>}
    </>
  );
}

function ChapterHead({ book, chNum, data, catalog, prefs, setPrefs, listen }) {
  const greek = prefs.lang === 'gr';
  const ot = isOT(book);
  // On phones the full header is tall. It scrolls away like the page, and turns into the pinned compact bar
  // only once just a bar's height of it is left on screen, so the space it keeps below it is already off
  // screen and nothing jumps or gapes. Wider screens shrink it in place after a short scroll.
  const phone = useMedia(PHONE);
  const headRef = useRef(null);
  const [swap, setSwap] = useState(90);
  const compact = useScrolledPast(phone ? swap : 90, phone ? swap - 8 : 30, { sticky: !phone }); // folds with the top bar on wider screens
  const settled = useHasBeen(compact);
  const barH = useRef(52);
  useLayoutEffect(() => {
    const el = headRef.current;
    if (!phone || !el) return;
    if (compact) { barH.current = el.offsetHeight; return; }
    const at = Math.max(90, Math.round(el.getBoundingClientRect().top + scrollY + el.offsetHeight - barH.current));
    if (at !== swap) setSwap(at);
  });
  // Wider screens: the big title scrolls away with the page, and once it has, the reading controls (language,
  // Listen, Share) join the book picker in the tool bar: one row instead of two. Phones keep the pinned header.
  const pinned = false; // phones: the navigation bar takes the title as it scrolls away (PhoneChrome)
  const inBar = !phone && compact;
  const [slot, setSlot] = useState(null);
  const [langBar, setLangBar] = useState(null);
  useLayoutEffect(() => {
    // Computers: Share and Aa always live at the tool bar's right (Listen joins them once scrolled), and the language
    // always sits by the search on its left.
    const el = !phone || inBar ? document.getElementById('bar-reading') : null;
    if (el !== slot) setSlot(el);
    const lb = !phone ? document.getElementById('bar-lang') : null;
    if (lb !== langBar) setLangBar(lb);
  });
  useSteadyHeader(headRef, pinned);
  // On phones the top bar (with the book, chapter and search) scrolls away; once it has, a chevron in this pinned
  // header opens the book picker straight away.
  // Phones: the language and "English under words" live in the Text sheet instead of on the page.
  useLanguageControl(phone ? {
    options: [{ id: 'en', label: 'English', sub: 'BSB' }, isOT(book) ? { id: 'gr', label: 'עברית', lang: 'he', sub: 'Hebrew' } : { id: 'gr', label: 'Ἑλληνικά', lang: 'grc', sub: 'Greek' }],
    value: prefs.lang === 'gr' ? 'gr' : 'en', set: (lang) => setPrefs({ lang }),
    under: greek ? { checked: prefs.interlinear, set: (interlinear) => setPrefs({ interlinear }) } : null,
  } : null);
  // Computers: the language switch sits by the search, with BSB (or, in the Greek or Hebrew, "English under words")
  // just after it. Share and Aa sit at the tool bar's far right, always. Listen sits beside the title; once the title
  // scrolls away it moves up beside Share, into empty space, and nothing else moves.
  const langSlot = greek
    ? <IlinToggle className="in-controls" checked={prefs.interlinear} onChange={(interlinear) => setPrefs({ interlinear })} />
    : <BsbLink className="rc-bsb" />;
  const langSeg = <LangSeg value={prefs.lang === 'gr' ? 'gr' : 'en'} onChange={(lang) => setPrefs({ lang })}
    orig={isOT(book) ? { label: 'עברית', lang: 'he' } : { label: 'Ἑλληνικά', lang: 'grc' }} />;
  const langControls = (
    <>
      {phone && inBar && greek && <IlinToggle className="in-controls" checked={prefs.interlinear} onChange={(interlinear) => setPrefs({ interlinear })} />}
      {langSeg}
    </>
  );
  // Computers' Listen, like the phone's toolbar pill: playing, the moving wave and where it is ("Mk 1:5 · 0:42");
  // with the player open but paused, Listen. Once listening, a click brings the player back into view; it never
  // starts or stops the audio (the player does that).
  const clockLine = useSyncExternalStore(subscribeMini, getPlayerClock, () => '');
  const sounding = useSyncExternalStore(subscribeNowPlaying, getNowPlaying, () => null) != null;
  const listenBtn = listen && (listen.on && sounding ? (
    <button type="button" className="pill listen listen-now" onClick={() => setPlayerMini(false)} aria-label={`Show the audio player, ${clockLine}`}>
      <Wave on /><span className="listen-label listen-where">{clockLine}</span>
    </button>
  ) : (
    <button type="button" className="pill listen" aria-pressed={listen.on} onClick={listen.on ? () => setPlayerMini(false) : listen.toggle} title="Listen to this chapter, read by Bob Souer">
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
      <span className="listen-label">Listen</span>
    </button>
  ));
  const pageControls = (
    <>
      {listen && (
        <button type="button" className="pill listen" aria-pressed={listen.on} onClick={listen.toggle} title="Listen to this chapter, read by Bob Souer">
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <span className="listen-label">Listen</span>
        </button>
      )}
      <ShareButton
        className="ch-share"
        label={`Share ${chapterLabel(book, chNum)}`}
        get={() => ({ title: `${chapterLabel(book, chNum)} · Attested`, text: greek ? `${chapterLabel(book, chNum)} in Greek, with the manuscript evidence behind every word:` : `${chapterLabel(book, chNum)} (BSB), with the manuscript evidence behind every word:`, url: shareUrl({ tool: 'text', book, chapter: chNum }) })}
      />
      <TextSettings prefs={prefs} setPrefs={setPrefs} translation={!greek || ot ? aboutUrl('bsb') : null} />
    </>
  );
  const readingControls = <>{langControls}{pageControls}</>;
  // What goes up into the tool bar: on computers the page's own controls always, and the language once scrolled.
  const shareAa = (
    <>
      <ShareButton
        className="ch-share"
        label={`Share ${chapterLabel(book, chNum)}`}
        get={() => ({ title: `${chapterLabel(book, chNum)} · Attested`, text: greek ? `${chapterLabel(book, chNum)} in Greek, with the manuscript evidence behind every word:` : `${chapterLabel(book, chNum)} (BSB), with the manuscript evidence behind every word:`, url: shareUrl({ tool: 'text', book, chapter: chNum }) })}
      />
      <TextSettings prefs={prefs} setPrefs={setPrefs} translation={!greek || ot ? aboutUrl('bsb') : null} />
    </>
  );
  const barControls = phone ? readingControls : <span className="rc-page">{inBar && <span className="rc-listen">{listenBtn}</span>}{shareAa}</span>;
  return (
    <>
      {slot && createPortal(barControls, slot)}
      {langBar && createPortal(<span className="rc-lang">{langSeg}{langSlot}</span>, langBar)}
      <header className={`ch-head${pinned ? ' compact' : ''}${settled && phone ? ' settled' : ''}`} ref={headRef}>
        <div className="ch-title">
          <div className="head-left">
            <HeadMark />
            {/* Phones: the title is the book picker (its chevron is the button); the top bar's own row is folded away. */}
            <h1 data-large-title lang={greek && !ot ? 'grc' : undefined} className={greek && !ot ? 'gr-title' : undefined} onClick={() => phone && dispatchEvent(new Event('attested:books'))}>
              <span className={`bk${greek && !ot && prefs.interlinear && titleGloss(book) ? ' gt-il' : ''}`} data-tip={greek && !ot && !prefs.interlinear ? titleTip(book) : undefined}>{greek && !ot ? (prefs.interlinear && titleGloss(book) ? <><span>{greekName(book)}</span><small lang="en">{titleGloss(book)}</small></> : greekName(book)) : <BookName book={book} />}</span>{greek && !ot && <span className="sr-only"> ({titleTip(book)})</span>}{book.chapters > 1 && <> <span className="cn">{chNum}</span></>}
            </h1>
            <button type="button" className="jump-toggle" aria-haspopup="dialog"
              aria-label="Choose a book and chapter" onClick={() => dispatchEvent(new Event('attested:books'))}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <button type="button" className="ch-find" aria-label="Find a book or verse" onClick={() => { raiseKeyboard(); dispatchEvent(new Event('attested:search')); }}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
            {/* Phones: which translation, quietly at the end of the title's row, so switching to Greek moves nothing. */}
            {phone && (!greek || ot) && <a className="ch-sub ch-bsb" href={aboutUrl('bsb')} aria-label="BSB: about the Berean Standard Bible">BSB <span className="ch-sub-i" aria-hidden="true">ⓘ</span></a>}
            {(!greek || ot) && <a className="pill bsb bsb-up" href={aboutUrl('bsb')} aria-label="BSB: about the Berean Standard Bible">BSB<span className="q-sm" aria-hidden="true">?</span></a>}
          </div>
          <div className="reading-controls">
            {inBar ? <span className="rc-moved" /> : phone ? readingControls : listenBtn}
            {listen && (
              // Phones, once the header has shrunk: a round play/pause button in place of the BSB link.
              <button
                type="button"
                className="listen-icon"
                aria-label={listen.on && listen.playing ? 'Pause the audio' : 'Listen to this chapter'}
                onClick={() => (listen.on ? dispatchEvent(new Event('attested:playpause')) : listen.toggle())}
              >
                {listen.on && listen.playing
                  ? <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" /><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" /></svg>
                  : <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>}
              </button>
            )}
            {phone && (!greek || ot) && <a className="pill bsb" href={aboutUrl('bsb')} title="Berean Standard Bible: what it is and why Attested uses it" aria-label="BSB: about the Berean Standard Bible">BSB<span className="q-sm" aria-hidden="true">?</span></a>}
          </div>
        </div>
        {/* Phones: under the title (the tool bar's BSB spot is too tight there). */}
        {greek && !ot && <IlinToggle className="under-title" checked={prefs.interlinear} onChange={(interlinear) => setPrefs({ interlinear })} />}
      </header>
      {ot ? <OtTools book={book} chNum={chNum} data={data} prefs={prefs} setPrefs={setPrefs} /> : (
        <div id="evidence-tools" className="evidence-tools">
          {data && <ConfidenceStrip chapter={data} catalog={catalog} />}
          <div className="ev-sum">
            <span>{data && <ChapterSummary chapter={data} catalog={catalog} />}</span>
            <button type="button" className="ev-more" aria-label="More: this chapter’s numbers and manuscript timeline" aria-expanded={!!prefs.details} aria-controls="ev-details" onClick={() => setPrefs({ details: !prefs.details })}>
              More
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
          {prefs.details && (
            <div id="ev-details" className="ev-details">
              <h3>This chapter</h3>
              {data && <ChapterStats chapter={data} catalog={catalog} />}
              <h3>Copies over time</h3>
              {catalog && <Timeline catalog={catalog} book={book} compact />}
            </div>
          )}
          {/* Switches for what the other tools add to the text: tick them off to hide it. */}
          <div className="key ev-key ev-switches" role="group" aria-label="What shows in the text">
          {['mark', 'matthew', 'luke'].includes(book.slug) && (
            <button type="button" className="lg-tog gp-tog" aria-pressed={prefs.pdots !== false} onClick={() => setPrefs({ pdots: prefs.pdots === false })}
              title="Show or hide the dots at passages the other Gospels share">
              <i className="lg-box" aria-hidden="true" />
              <span><span className="par-mark" aria-hidden="true"><i className="pd-mk on" /><i className="pd-mt on" /><i className="pd-lk on" /></span><b className="lg-gp">Parallels</b></span>
            </button>
          )}
          {/* Only where this chapter has a later layer to show. */}
          {layersIn(book.slug, chNum).length > 0 && <button type="button" className="lg-tog" aria-pressed={!!prefs.layers} onClick={() => setPrefs({ layers: !prefs.layers })}
            title="Show or hide where scholars argue a passage was added, joined on or quoted (every copy has these)">
            <i className="lg-box" aria-hidden="true" />
            <span><i className="sw-ly" aria-hidden="true" /><b>Later layers</b></span>
          </button>}
          </div>
        </div>
      )}
    </>
  );
}


// Old Testament chapters: in place of the confidence strip, the places where the ancient traditions disagree,
// as ticks on the same strip; the switch to show them; and the chapter's note under More.
// Chapters written partly in Aramaic rather than Hebrew.
const ARAMAIC = { daniel: [2, 3, 4, 5, 6, 7], ezra: [4, 5, 6, 7], jeremiah: [10] };

// The floating Sources switch sits on the left, by the margin where the source letters run: just left of the rail when
// there's room (computers), else at the screen's left edge (phones), over the text if need be.
function FloatingSources({ leaving, ...props }) {
  const ref = useRef(null);
  const [left, setLeft] = useState(12);
  useLayoutEffect(() => {
    const place = () => {
      // Just right of the source lines and the letters beside them (a lane's letter can face right), over the text.
      const lines = [...document.querySelectorAll('.src-rail, .src-rail .src-l')].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
      const x = lines.length ? Math.max(...lines.map((r) => r.right)) + 8 : (document.querySelector('.text')?.getBoundingClientRect().left ?? 12);
      setLeft(Math.max(12, Math.round(x)));
    };
    place();
    const later = setTimeout(place, 400); // the lines draw after the text lays out
    addEventListener('resize', place);
    return () => { clearTimeout(later); removeEventListener('resize', place); };
  }, [String(props.letters)]);
  return <SourcesSwitch ref={ref} className={`src-float${leaving ? ' leaving' : ''}`} style={{ left, right: 'auto' }} {...props} />;
}

// The Sources switch, its letters lit for the sources in this chapter: the key to the colors as well.
const SourcesSwitch = forwardRef(function SourcesSwitch({ on, letters, split, onToggle, className = '', style }, ref) {
  return (
    <button ref={ref} type="button" className={`lg-tog ${className}`} style={style} aria-pressed={on} onClick={onToggle}
      title="Show or hide the sources scholars find woven together here (the Documentary Hypothesis)">
      <i className="lg-box" aria-hidden="true" />
      <span><b>Sources</b><span className="sw-src" aria-hidden="true">{[...(split ? 'JEDP' : 'JDP')].map((x) => <i key={x} className={`src-${x}${letters.includes(x) ? '' : ' off'}`}>{x}</i>)}</span></span>
    </button>
  );
});

function OtTools({ book, chNum, data, prefs, setPrefs }) {
  const t = traditionsIn(book.slug, chNum);
  const n = data?.verses.length ?? 0;
  const lacking = t.bands.reduce((k, b) => k + b.to - b.from + 1, 0);
  const at = new Set([...t.words.keys()].map((k) => Number(k.split(':')[0])));
  const on = prefs.trad !== false;
  // The sources scholars find woven together (the Documentary Hypothesis), where they're assigned.
  const src = sourcesIn(book.slug, chNum);
  const srcOn = prefs.srcs !== false;
  const phone = useMedia(PHONE);
  const srcRef = useRef(null);
  const [srcGone, setSrcGone] = useState(false);
  // It floats in a chapter where Sources has been on (when it opened, or since); switched off, it stays to switch back.
  const [everOn, setEverOn] = useState(srcOn);
  const [onAt, setOnAt] = useState(`${book.slug}-${chNum}`);
  if (onAt !== `${book.slug}-${chNum}`) { setOnAt(`${book.slug}-${chNum}`); setEverOn(srcOn); }
  else if (srcOn && !everOn) setEverOn(true);
  // Switched off while floating: it stays put for 3 seconds (time to change your mind), then slides up out of the way
  // and stays gone until Sources is switched on again, from the switch in its place at the top, or another chapter.
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (srcOn || !everOn || !srcGone) return;
    const t = setTimeout(() => setLeaving(true), 3000);
    return () => clearTimeout(t);
  }, [srcOn, everOn, srcGone]);
  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => { setEverOn(false); setLeaving(false); }, 420);
    return () => clearTimeout(t);
  }, [leaving]);
  useEffect(() => {
    const el = srcRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(([e]) => setSrcGone(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, [src]);
  const srcMap = lensMap(!!prefs.dhsplit);
  const srcAll = src ? [...src.verses.values()].flatMap((x) => [x.a, x.b]).filter(Boolean) : [];
  const srcLetters = [...new Set(srcAll.map(srcMap).flatMap((x) => (x === 'JE' ? ['J', 'E'] : [x])).filter((x) => x !== '?'))].sort((a, b) => 'JEDP'.indexOf(a) - 'JEDP'.indexOf(b));
  const srcHasE = srcAll.includes('E') || srcAll.includes('JE');
  // Notes on where the traditions disagree are hand-written, chapter by chapter; most chapters have none yet,
  // and then the strip and the switch have nothing to show.
  const has = at.size > 0 || lacking > 0;
  return (
    <div id="evidence-tools" className="evidence-tools">
      {data && has && (
        <div className="tr-strip" aria-hidden="true">
          {data.verses.map((v) => (
            <i key={v.v} className={at.has(v.v) ? 'w' : t.bands.some((b) => v.v >= b.from && v.v <= b.to) ? 'b' : ''} />
          ))}
        </div>
      )}
      <div className="ev-sum">
        <span className="ev-sum-t">
          {at.size > 0 && <><b>{at.size}</b> {at.size === 1 ? 'reading' : 'readings'} where the ancient witnesses disagree</>}
          {at.size > 0 && lacking > 0 && ' · '}
          {lacking > 0 && <><b>{lacking}</b> of {n} verses not in the Septuagint</>}
          {!has && (ARAMAIC[book.slug]?.includes(chNum) ? 'The Masoretic text, partly in Aramaic, with the BSB English' : 'The Hebrew (Masoretic) text, with the BSB English')}
        </span>
        <button type="button" className="ev-more" aria-label="More: about this chapter’s witnesses" aria-expanded={!!prefs.details} aria-controls="ev-details" onClick={() => setPrefs({ details: !prefs.details })}>
          More
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>
      {prefs.details && (
        <div id="ev-details" className="ev-details">
          <h3>The witnesses</h3>
          <p>The English follows the Masoretic Text, the Hebrew copied by Jewish scribes and fixed in medieval codices like the Aleppo (c. 930) and Leningrad (1008). Older witnesses survive beside it: the Greek Septuagint, translated in the last centuries BCE, and the Dead Sea Scrolls, copied from the 3rd c. BCE to the 1st c. CE. Where they differ in a way that matters, Attested marks it.</p>
          {/* Phones: the marks stay on; the switch lives here, out of the way. */}
          {phone && has && <div className="key ev-key ev-switches">{has && <button type="button" className="lg-tog" aria-pressed={on} onClick={() => setPrefs({ trad: !on })}
          title="Show or hide where the Hebrew, the Greek Septuagint and the Dead Sea Scrolls disagree">
          <i className="lg-box" aria-hidden="true" />
          <span><i className="sw-ly" aria-hidden="true" /><b>Where the traditions disagree</b></span>
        </button>}</div>}
        </div>
      )}
      {(src || (has && !phone)) && <div className="key ev-key ev-switches" role="group" aria-label="What shows in the text">
        {!phone && has && <button type="button" className="lg-tog" aria-pressed={on} onClick={() => setPrefs({ trad: !on })}
          title="Show or hide where the Hebrew, the Greek Septuagint and the Dead Sea Scrolls disagree">
          <i className="lg-box" aria-hidden="true" />
          <span><i className="sw-ly" aria-hidden="true" /><b>Where the traditions disagree</b></span>
        </button>}
        {src && <SourcesSwitch ref={srcRef} on={srcOn} letters={srcLetters} split={!!prefs.dhsplit} onToggle={() => setPrefs({ srcs: !srcOn })} />}
        {/* Once the switch has scrolled away it floats by the margin, under the header, on any screen: the key to the
            colors, and the way to switch them off, always in view in a chapter where Sources has been on. */}
        {src && srcGone && everOn && createPortal(
          <FloatingSources leaving={leaving} on={srcOn} letters={srcLetters} split={!!prefs.dhsplit} onToggle={() => setPrefs({ srcs: !srcOn })} />, document.body)}
        {src && srcOn && srcHasE && <label className="cmp-mark src-split"><input type="checkbox" checked={!!prefs.dhsplit} onChange={(e) => setPrefs({ dhsplit: e.target.checked })} /> Split J and E</label>}
        {src && <a className="order-why" href={aboutUrl('dh')} title="The Torah’s sources: what J, E, D and P are" aria-label="The Torah’s sources: what J, E, D and P are">
          <span className="q-sm" aria-hidden="true">?</span>
        </a>}
      </div>}
    </div>
  );
}

// The menu by a tapped verse number.
function VerseMenu({ at, book, chapter, verse, canListen, onListen, onDone }) {
  if (!verse) return null;
  const ref = verseLabel(book, chapter, verse.v);
  const doShare = () => {
    onDone();
    share({
      title: `${ref} · Attested`,
      text: verse.chunks ? `${ref} (BSB): ${quote(verseText(verse))}\nSee the manuscripts behind every word:` : `${ref}: a verse the earliest manuscripts don’t have. See the evidence:`,
      url: shareUrl({ tool: 'text', book, chapter, from: verse.v, to: verse.v }),
    });
  };
  const left = Math.min(Math.max(8, at.x - 8), innerWidth - 228);
  return (
    <div className="verse-menu" role="menu" style={{ left, top: at.y + 6 - (scrollY - at.sy) }}>
      <button type="button" role="menuitem" onClick={doShare}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>
        Share {ref}
      </button>
      {canListen && verse.chunks && (
        <button type="button" role="menuitem" onClick={onListen}>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
          Listen from here
        </button>
      )}
    </div>
  );
}

function NeedsWide({ go }) {
  return (
    <main id="main" className="needs-wide">
      {/* A phone turning from upright to sideways. */}
      <svg className="turn-phone" viewBox="0 0 96 96" width="88" height="88" aria-hidden="true">
        <path className="turn-arrow" d="M78 16a34 34 0 0 1 8 28" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path className="turn-arrow" d="M81 38l5 7 6-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <g className="turn-body">
          <rect x="34" y="20" width="28" height="50" rx="5" fill="none" stroke="currentColor" strokeWidth="3.5" />
          <line x1="44" y1="62" x2="52" y2="62" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </g>
      </svg>
      <h1>Parallels needs a wider screen</h1>
      <p>
        It lays the Gospels side by side, and Kings beside Chronicles, so you can watch one writer copy from another.
        Open it on a computer or tablet, or make this window wider.
      </p>
      <p className="needs-wide-actions">
        <button type="button" className="btn" onClick={() => go({ tool: 'text', ...lastPlace('text'), from: null, to: null })}>Keep reading instead</button>
      </p>
    </main>
  );
}

// The previous/next chapter buttons at the end of the page (they cross into the next book).
function ChapterNav({ prev, next }) {
  return (
    <nav className="ch-nav" aria-label="Chapters">
      {prev ? <button type="button" onClick={prev.go}><span aria-hidden="true">← </span><span className="sr-only">Previous: </span><NavLabel {...prev} /></button> : <span />}
      {next ? <button type="button" onClick={next.go}><span className="sr-only">Next: </span><NavLabel {...next} /><span aria-hidden="true"> →</span></button> : <span />}
    </nav>
  );
}

function NavLabel({ book, chapter }) {
  return <span><BookName book={book} />{book.chapters > 1 && ` ${chapter}`}</span>;
}


function Failure({ what }) {
  return <p className="failure">Couldn’t load {what}. Check your connection and reload the page.</p>;
}

// Opening Parallels without a passage starts at the Baptism of Jesus (passage 6),
// else the writer's first passage.
// Kings & Chronicles opens at Saul's death (k3).
function defaultPassage(index, writer, home = '6') {
  if (!index) return null;
  const ps = passagesFor(index, writer);
  return (ps.find((p) => p.n === home) ?? ps[0])?.n ?? null;
}

// Move the selection one word (Greek) or phrase (English) forward or back, across verses.
function step(data, sel, dir) {
  const greek = sel.gi != null;
  const len = (v) => (v.omitted ? 0 : greek ? v.words.length : v.chunks.length);
  let vi = sel.vi;
  let i = (greek ? sel.gi : sel.ci) + dir;
  while (vi >= 0 && vi < data.verses.length) {
    if (i >= 0 && i < len(data.verses[vi])) return greek ? { vi, gi: i } : { vi, ci: i };
    vi += dir;
    if (vi < 0 || vi >= data.verses.length) return null;
    i = dir > 0 ? 0 : len(data.verses[vi]) - 1;
  }
  return null;
}
