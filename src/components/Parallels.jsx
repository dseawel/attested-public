import MatchFeedback from './MatchFeedback.jsx';
import { feedbackAnswers } from '../lib/feedback.js';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePublishHeight, rootPx } from '../hooks/useScrolledPast.js';
import Tooltip from './Tooltip.jsx';
import Pager from './Pager.jsx';
import HeadMark from './HeadMark.jsx';
import { useTooltip } from '../hooks/useTooltip.js';
import { usePassage, useJson } from '../hooks/useData.js';
import { GOSPELS, PSETS, orderById } from '../data/gospels.js';
import { analyze, chunkMatch, sourcesFor, wordMatch, passagesFor } from '../lib/parallels.js';
import { bookBySlug, greekName } from '../data/books.js';
import { titleTip, titleGloss } from '../lib/greekTips.js';
import GpScrolls from './GpScrolls.jsx';
import PassagePicker from './PassagePicker.jsx';
import { useMedia } from '../hooks/useMedia.js';

const SLUG = { mt: 'matthew', mk: 'mark', lk: 'luke' };
// The Gospel's name, as the Greek manuscripts title it when reading in Greek (Κατὰ Μᾶρκον).
const gospelName = (g, lang) => (lang === 'gr' && SLUG[g] ? greekName(bookBySlug(SLUG[g])) : GOSPELS[g].name);
// A Gospel's name as shown: in Greek, its title (with its English on hover); in the interlinear, the English set
// under it, as under every Greek word.
function GName({ g, script, ilin, lang }) {
  const b = bookBySlug(SLUG[g]);
  const gr = script === 'gr' && lang === 'gr';
  const gloss = gr && ilin ? titleGloss(b) : null;
  if (gloss) return <span className="gt-il"><span lang="grc">{gospelName(g, lang)}</span><small>{gloss}</small></span>;
  return <span lang={gr ? 'grc' : undefined} data-tip={gr ? titleTip(b) : undefined}>{gospelName(g, lang)}</span>;
}
import { gloss } from '../lib/evidence.js';
import IlinToggle from './IlinToggle.jsx';
import { EditorMarks, EditorTray } from './EditorSlot.jsx';
import TextSettings from './TextSettings.jsx';
import { pronounce } from '../lib/pronounce.js';
import Loader from './Loader.jsx';
import LangSeg from './LangSeg.jsx';

// One parallel passage, seen from the desk of the Gospel writer you choose:
// your sources on the left, your Gospel on the right, with the words you took highlighted.
// App's scroll-to-top asks here first: true would keep the books in view rather than going to the top of the page.
// (The ← → buttons under the columns that set it are gone; the ‹ › beside the title step through passages.)
let toBooks = false;
export const takeToBooks = () => { const t = toBooks; toBooks = false; return t; };

// The books' text size: Parallels' own steps (smaller ones than Read's), starting each visit at 0.94.
export const GP_SIZES = [0.76, 0.82, 0.88, 0.94, 1, 1.12, 1.26];
export const GP_SIZE = 3;

export default function Parallels({ index, passageId, writer, prefs, setPrefs, go, pset = PSETS.gospels, onFind, size = GP_SIZE, setSize }) {
  const kings = pset.id === 'kings';
  // The original language: Greek for the Gospels, Hebrew (read right to left) for Kings & Chronicles.
  const script = prefs.lang !== 'gr' ? 'en' : kings ? 'he' : 'gr';
  const meta = index.passages.find((p) => p.n === passageId);
  const { data: loaded, error } = usePassage(meta, pset.dir);
  // While the next passage's file loads, keep showing the last one: the whole-Gospel scrolls must not unmount
  // (and lose their places) for a moment between passages.
  const lastPassage = useRef(null);
  if (loaded) lastPassage.current = loaded;
  const passage = loaded ?? lastPassage.current;
  const order = orderById(prefs[pset.pref]);
  const [off] = useState(() => new Set()); // sources off the desk (none, now the desk always holds them all)
  const [tab, setTab] = useState(writer); // which column shows on phones
  useEffect(() => setTab(writer), [writer, passageId]);

  // Authoring a book in the middle of the order, a passage none of your sources tell has nothing on your desk to
  // compare (it's yours alone, or shared only with a book written after you): it leaves the passage menu, the arrows
  // and the bar. Authoring the last book, every passage stays (what you wrote alone is part of your book's story).
  const everyPassage = passagesFor(index, writer);
  const srcBooks = sourcesFor(order, writer);
  const middle = srcBooks.length > 0 && order.order.indexOf(writer) < order.order.length - 1;
  const list = useMemo(() => (middle ? everyPassage.filter((p) => p.n === passageId || srcBooks.some((g) => p.refs?.[g])) : everyPassage),
    [everyPassage, middle, passageId, srcBooks.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const [finding, setFindingRaw] = useState(false); // the passage search, opened from the folded header's title
  const [pickAt, setPickAt] = useState(null);
  // It floats over the page (the folded header clips), just under the title.
  const setFinding = (on) => {
    const h = on && document.querySelector('.par-head h1');
    if (h) { const b = h.getBoundingClientRect(); setPickAt({ top: b.bottom + 8, left: b.left }); }
    setFindingRaw(on);
  };
  const i = list.findIndex((p) => p.n === passageId);
  const prev = list[i - 1], next = list[i + 1];

  const allSources = sourcesFor(order, writer).filter((s) => passage?.cols[s]);
  const sources = allSources.filter((s) => !off.has(s));
  // The whole-book scrolls match every earlier book (that isn't switched off), not just those in the current passage:
  // otherwise reading into a passage one book lacks unhooks that book's words everywhere.
  const scrollSources = sourcesFor(order, writer).filter((s) => !off.has(s));
  const result = useMemo(
    () => (passage && passage.cols[writer] ? analyze(passage, writer, sources) : null),
    [passage, writer, sources.join()], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const links = useMemo(
    () => (passage && passage.cols[writer] ? linkWords(passage, writer, sources) : null),
    [passage, writer, sources.join()], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const deskRef = useRef(null);
  // Wide screens: each book is one continuous scroll (a whole Gospel, or all of Samuel–Kings and of Chronicles).
  const scrollMode = useMedia('(min-width: 700px) and (min-height: 521px)');
  const [pin, setPin] = useState(0); // bumps each time a word is clicked (or the click is cleared)
  const lit = useLinkedHighlight(deskRef, links, () => setPin((n) => n + 1));
  const jumps = useOffscreenMatches(deskRef, pin);
  useColumnHeights(deskRef, passage);
  // Phones show one Gospel at a time: after you click a word, the next Gospel you open opens at its match.
  useEffect(() => {
    const desk = deskRef.current;
    if (!desk?.querySelector('.pinned')) return;
    desk.querySelector('.par-col.show .lit')?.scrollIntoView({ block: 'center' });
  }, [tab]);

  const headRef = useRef(null);
  // The passage header never folds: its title row always at the compact size, the whole-book bar always shown.
  const compact = true;
  // The title stays on one line: shrink it (down to 18px) until it fits beside the arrows and the controls.
  const titleRef = useRef(null);
  const [titleSize, setTitleSize] = useState(null);
  useLayoutEffect(() => {
    const h = titleRef.current;
    if (!h) return undefined;
    const fit = () => {
      // The feedback link beside it gives way first: its short wording, then nothing if even the smallest title is cut.
      const row = h.parentElement;
      const over = () => h.scrollWidth > h.clientWidth + 1;
      h.style.fontSize = '';
      row.dataset.mf = 'long';
      if (over()) row.dataset.mf = 'short';
      const shrink = () => { let px = parseFloat(getComputedStyle(h).fontSize); while (over() && px > 18) { px -= 1; h.style.fontSize = `${px}px`; } };
      shrink();
      if (over()) { row.dataset.mf = 'none'; h.style.fontSize = ''; shrink(); }
      setTitleSize(h.style.fontSize || null);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(h.parentElement);
    return () => ro.disconnect();
  }, [meta?.title, compact, !!passage]); // eslint-disable-line react-hooks/exhaustive-deps
  usePublishHeight(headRef, '--phead');

  if (!meta) return <p className="loading">Choose a passage above.</p>;
  if (error) return <p className="failure">Couldn’t load this passage. Check your connection and reload.</p>;
  if (!passage) return <Loader />;
  if (!passage.cols[writer]) {
    const here = Object.keys(passage.cols);
    return (
      <div className="par" style={{ '--ps': GP_SIZES[size] ?? 1 }}>
        <h1 className="par-h1">{meta.title}</h1>
        <p className="par-sum">{GOSPELS[writer].name} has no version of this passage. Write it as:</p>
        <div className="reading-controls">
          {here.map((g) => <button key={g} type="button" className="pill" onClick={() => go({ tool: 'parallels', passage: meta.n, writer: g })}>{GOSPELS[g].name}</button>)}
        </div>
      </div>
    );
  }

  const columns = [...allSources, writer];
  // Every Gospel keeps its place in the chosen order: earlier ones that tell the passage are books on your desk,
  // later ones a closed spine (written after you), and any that doesn't tell it an empty one.
  const seq = order.order;
  const slots = seq.map((g) => ({ g, kind: g === writer ? 'page' : !passage.cols[g] ? 'none' : seq.indexOf(g) < seq.indexOf(writer) ? 'book' : 'later' }));
  // Opening a spine changes who you're authoring: the Authoring menu above flashes so the change is seen.
  const setWriter = (w) => { setPrefs({ [kings ? 'kwriter' : 'pwriter']: w }); go({ tool: 'parallels', passage: passageId, writer: w }); dispatchEvent(new CustomEvent('gp-writer-flash')); };
  const W = GOSPELS[writer];

  return (
    <div className="par" style={{ '--ps': GP_SIZES[size] ?? 1 }}>
      <header className="par-head compact static" ref={headRef}>
        <div className="ch-title">
          <div className="head-left">
            <HeadMark />
            {/* The passage arrows sit beside the title (not beside the desk). */}
            <button type="button" className="title-chev" disabled={!prev} onClick={() => prev && go({ tool: 'parallels', passage: prev.n, writer })}
              aria-label={prev ? `Previous: ${prev.title}` : 'No previous passage'} title={prev?.title}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            {/* The magnifier sits just inside the left arrow, before the title. */}
            {onFind && (
              <button type="button" className="title-chev title-search" onClick={() => setFinding(true)} aria-label="Find another passage" title="Find another passage">
                <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M16 16l4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              </button>
            )}
            {/* The title (or the magnifier beside it) opens the passage search just below it. One line, always:
                a long title shrinks to fit (see fitTitle). */}
            <h1 ref={titleRef} className="one-line" style={titleSize ? { fontSize: titleSize } : undefined}>
              {onFind ? <button type="button" className="title-find" onClick={() => setFinding(true)} title="Find another passage">{meta.title}</button> : meta.title}
            </h1>
            <button type="button" className="title-chev" disabled={!next} onClick={() => next && go({ tool: 'parallels', passage: next.n, writer })}
              aria-label={next ? `Next: ${next.title}` : 'No next passage'} title={next?.title}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <MatchFeedback passage={meta} order={order} writer={writer} />
            {finding && createPortal(
              <div className="title-picker" style={pickAt}>
                <PassagePicker passages={list} writer={writer} value={passageId} autoFocus onClose={() => setFinding(false)}
                  onPick={(p) => { setFinding(false); go({ tool: 'parallels', passage: p.n, writer }); }}
                  sources={sourcesFor(order, writer)} order={seq} />
              </div>, document.body,
            )}
          </div>
          <div className="reading-controls">
            {prefs.lang === 'gr' && !kings && <IlinToggle className="in-controls" checked={prefs.interlinear} onChange={(interlinear) => setPrefs({ interlinear })} />}
            <LangSeg value={prefs.lang === 'gr' ? 'gr' : 'en'} onChange={(lang) => setPrefs({ lang })}
              orig={kings ? { label: 'עברית', lang: 'he' } : { label: 'Ἑλληνικά', lang: 'grc' }} />
            {/* Aa: the books' text size. */}
            <TextSettings prefs={prefs} setPrefs={setPrefs} sizeOnly steps={GP_SIZES} value={size} onSize={setSize} ownDefault={GP_SIZE} />
          </div>
        </div>
        {/* Authoring the first Gospel in the order, nothing is on your desk, so the bar would be empty. */}
        {sourcesFor(order, writer).length > 0 && (
          <BookBar list={list} writer={writer} sources={sourcesFor(order, writer)} current={passageId} dir={pset.dir}
            go={(n) => go({ tool: 'parallels', passage: n, writer })} />
        )}
      </header>

      <div className="par-tabs seg" role="group" aria-label="Show column">
        {columns.map((g) => (
          <button key={g} type="button" aria-pressed={tab === g} onClick={() => setTab(g)}>
            <GName g={g} script={script} ilin={prefs.lang === 'gr' && !kings && !!prefs.interlinear} lang={kings ? 'en' : prefs.lang} />{g === writer ? ' (you)' : ''}
          </button>
        ))}
      </div>

      <Pager
        prev={prev ? { label: prev.title, go: () => go({ tool: 'parallels', passage: prev.n, writer }) } : null}
        next={next ? { label: next.title, go: () => go({ tool: 'parallels', passage: next.n, writer }) } : null}
      >
      {scrollMode ? (
        <GpScrolls index={index} passageId={passageId} writer={writer} sources={scrollSources} script={script} ilin={prefs.lang === 'gr' && !kings && !!prefs.interlinear} size={size} deskRef={deskRef} dir={pset.dir}
          step /* the books keep pace (Scroll independently is off for now) */
          onPin={() => setPin((n) => n + 1)}
          cols={seq.filter((g) => seq.indexOf(g) <= seq.indexOf(writer))}
          heads={seq.map((g) => ({ g, kind: g === writer ? 'page' : seq.indexOf(g) < seq.indexOf(writer) ? 'book' : 'later' })).map(({ g, kind }) => {
            if (kind === 'later') return { g, kind, spine: (
              <button key={g} type="button" className="par-spine later" data-g={g} onClick={() => setWriter(g)}
                title={`${GOSPELS[g].name} wrote after you, in this order. Author ${GOSPELS[g].name} to read it beside the others.`}
                aria-label={`${GOSPELS[g].name} wrote after you, in this order. Author ${GOSPELS[g].name} instead`}>
                <span className="dot" style={{ background: GOSPELS[g].color }} /><span className="sp-t">{GOSPELS[g].name} · wrote after you</span>
              </button>
            ) };
            const isWriter = g === writer;
            return {
              g, kind: isWriter ? 'page' : 'book', off: !isWriter && off.has(g),
              head: (
                <>
                  <h2>
                    {/* Any book but yours: its heading is a button that makes you its author. */}
                    {isWriter ? (
                      <>
                        <span className="gname">
                          <span className="dot" style={{ background: GOSPELS[g].color }} />
                          {kings ? <span>{GOSPELS[g].name}</span>
                            : <GName g={g} script={script} ilin={prefs.lang === 'gr' && !kings && !!prefs.interlinear} lang={prefs.lang} />}
                        </span>
                        {meta.refs[g] && <span className="ref">{meta.refs[g]}</span>}
                        <span className="role-you">Authoring</span>
                      </>
                    ) : (
                      <button type="button" className="par-author" onClick={() => setWriter(g)} title={`Author ${GOSPELS[g].name}`}>
                        <span className="gname">
                          <span className="dot" style={{ background: GOSPELS[g].color }} />
                          {kings ? <span>{GOSPELS[g].name}</span>
                            : <GName g={g} script={script} ilin={prefs.lang === 'gr' && !kings && !!prefs.interlinear} lang={prefs.lang} />}
                        </span>
                        {meta.refs[g] && <span className="ref">{meta.refs[g]}</span>}
                        <span className="role-try" aria-hidden="true">Author</span>
                      </button>
                    )}
                  </h2>
                  {jumps[g] && (
                    <button type="button" className={`jump-tag ${jumps[g].dir}`} onClick={(e) => { e.stopPropagation(); jumps[g].el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>
                      {jumps[g].dir === 'up' ? '↑ Match above' : '↓ Match below'}
                    </button>
                  )}
                </>
              ),
            };
          })} />
      ) : (
      <div className="desk" ref={deskRef} {...lit}>
      <div className="par-cols" style={{ '--gt': slots.map((x) => (x.kind === 'page' ? 'minmax(0, var(--fp))' : x.kind === 'book' ? 'minmax(0, var(--fb))' : 'var(--fs)')).join(' ') }}>
        {slots.map(({ g, kind }) => {
          if (kind === 'later') return (
            <button key={g} type="button" className="par-spine later" data-g={g} onClick={() => setWriter(g)}
              title={`${GOSPELS[g].name} tells this too. Author ${GOSPELS[g].name} to see it beside the others.`}
              aria-label={`${GOSPELS[g].name} wrote after you, in this order. Author ${GOSPELS[g].name} instead`}>
              <span className="dot" style={{ background: GOSPELS[g].color }} /><span className="sp-t">{GOSPELS[g].name} · wrote after you</span>
            </button>
          );
          if (kind === 'none') return (
            <div key={g} className="par-spine none" data-g={g} role="note" aria-label={`${GOSPELS[g].name} doesn’t tell this passage`}>
              <span className="dot" style={{ background: GOSPELS[g].color }} /><span className="sp-t">Not in {GOSPELS[g].name}</span>
            </div>
          );
          const isWriter = g === writer;
          const map = isWriter ? result.forWriter : (result.forSource[g] ?? new Map());
          return (
            // Focusable, so keyboard readers can scroll each Gospel with the arrow keys once it scrolls on its own.
            <section key={g} className={`par-col ${isWriter ? 'page' : 'book'}${tab === g ? ' show' : ''}${!isWriter && off.has(g) ? ' off' : ''}`} data-g={g}
              tabIndex={0} aria-label={GOSPELS[g].name}>
              <header className="par-col-head">
                <h2>
                  {isWriter ? (
                    <>
                      <span className="gname">
                        <span className="dot" style={{ background: GOSPELS[g].color }} />
                        {/* Kings & Chronicles: the book itself names the column (2 Kings 22:3–23:3). */}
                        {kings ? <span>{meta.refs[g]}</span>
                          : <GName g={g} script={script} ilin={prefs.lang === 'gr' && !kings && !!prefs.interlinear} lang={prefs.lang} />}
                      </span>
                      {!kings && <span className="ref">{meta.refs[g]}</span>}
                      <span className="role-you">Authoring</span>
                    </>
                  ) : (
                    <button type="button" className="par-author" onClick={() => setWriter(g)} title={`Author ${GOSPELS[g].name}`}>
                      <span className="gname">
                        <span className="dot" style={{ background: GOSPELS[g].color }} />
                        {kings ? <span>{meta.refs[g]}</span>
                          : <GName g={g} script={script} ilin={prefs.lang === 'gr' && !kings && !!prefs.interlinear} lang={prefs.lang} />}
                      </span>
                      {!kings && <span className="ref">{meta.refs[g]}</span>}
                      <span className="role-try" aria-hidden="true">Author</span>
                    </button>
                  )}
                </h2>
                {jumps[g] && (
                  <button type="button" className={`jump-tag ${jumps[g].dir}`} onClick={(e) => { e.stopPropagation(); jumps[g].el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>
                    {jumps[g].dir === 'up' ? '↑ Match above' : '↓ Match below'}
                  </button>
                )}
              </header>
              <Column verses={passage.cols[g]} map={map} gospel={g} isWriter={isWriter} strip={allSources.length > 0} script={script} ilin={prefs.lang === 'gr' && !kings && !!prefs.interlinear} />
            </section>
          );
        })}
      </div>
      </div>
      )}
      </Pager>
      <EditorMarks />
      <EditorTray where={`${seq.map((g) => GOSPELS[g].name).join(' → ')}, writing ${W.name}`} titles={everyPassage} answers={feedbackAnswers(meta, order, writer)} kings={kings} />
    </div>
  );
}

// Under the whole-Gospel bar: one line, the key, and the rest (full numbers, what shared wording does and
// doesn't show, the credit) under More.
// lead: the writer's choices bar, which shares the ? and More's row.
// Across the top: the whole Gospel you're writing, passage by passage in its own order, each as wide as its
// Greek, filled from the top with what it took from each source (word for word, then adapted) and gray for
// the writer's own. The current passage is marked; click any other to go there.
function BookBar({ list, writer, sources, current, go, dir = 'parallels' }) {
  const { data: sum } = useJson(`${dir}/summary.json`);
  const [hv, setHv] = useState(null);
  const barRef = useRef(null);
  const wrapRef = useRef(null);
  const noteRef = useRef(null);
  const shown = useRef(null); // the last passage named, kept while the card fades out
  // The bar under the pointer lifts (CSS, .bb-p.on: a transform, so nothing else on the bar moves or is measured).
  const swell = () => {};
  // The note rides above the passage you're on, gliding as you move, kept inside the bar's width.
  // It floats over the page (the passage header clips what leaves it), so it's placed from the screen positions.
  const place = () => {
    const w = wrapRef.current, n = noteRef.current, el = barRef.current?.querySelector('.bb-p.on');
    if (!w || !n || !el) return;
    const box = w.getBoundingClientRect(), b = el.getBoundingClientRect(), half = n.offsetWidth / 2;
    n.style.left = `${Math.max(box.left + half, Math.min(box.right - half, b.left + b.width / 2))}px`;
    n.style.top = `${box.top - 16}px`; // clear of the swollen bars
  };
  useLayoutEffect(() => { if (hv) requestAnimationFrame(() => requestAnimationFrame(place)); });
  // The card is pinned to the screen: if the page moves under it, let it go.
  useEffect(() => {
    if (!hv) return undefined;
    const off = () => { setHv(null); swell(null); };
    addEventListener('scroll', off, { passive: true });
    return () => removeEventListener('scroll', off);
  }, [hv]);
  // A picked mark that the page went past (arrows, another link) leaves; the current passage's own ring takes over.
  const [picked, setPicked] = useState(null);
  // The passage just reached glows: its ring in the writer's color for a moment, then back to the plain ring.
  const [fresh, setFresh] = useState(null);
  const freshT = useRef(0);
  const glow = (n) => { setFresh(n); clearTimeout(freshT.current); freshT.current = setTimeout(() => setFresh(null), 320); };
  useEffect(() => { setPicked(null); glow(current); }, [current]);
  if (!sum || !list.length) return null;
  const rows = list.map((p) => {
    const r = sum[p.n]?.[writer];
    const t = r?.t ?? 0;
    const have = sources.filter((s) => p.refs[s]);
    const c = have.length ? r?.[have.join('+')] ?? r?.[[...have].reverse().join('+')] : null;
    // Bands from the bottom, like books on a shelf: first source, second source, both, adapted; the rest is the writer's own.
    let parts = [];
    let slices = null; // where the matches fall, start to end: each slice's kind (a source's id, 'both', 'e' or null)
    if (c && have.length === 1) parts = [[have[0], c[0]], ['e', c[3]]];
    else if (c) {
      const [a, b] = r[have.join('+')] ? have : [...have].reverse();
      parts = [[a, c[0]], [b, c[1]], ['both', c[2]], ['e', c[3]]];
    }
    if (c?.[4]) {
      // 16 slices, start to end: how much of each came from the first source, the second, and how much is reworded.
      const [a, b] = have.length === 1 ? have : r[have.join('+')] ? have : [...have].reverse();
      slices = [];
      for (let i = 0; i + 2 < c[4].length; i += 3) slices.push({ a, b, x: +c[4][i], y: +c[4][i + 1], e: +c[4][i + 2] });
    }
    // The real runs of words, start to end (summary's sixth field): [kind, how many], kind a, b, c (both), e or '.'.
    let runs = null;
    if (c?.[5]) {
      const [a, b] = have.length === 1 ? have : r[have.join('+')] ? have : [...have].reverse();
      runs = [...c[5].matchAll(/([abce.])(\d+)/g)].map(([, k, n]) => ({ k, n: +n, a, b }));
    }
    const copied = parts.reduce((n, [k, x]) => n + (k === 'e' ? 0 : x), 0);
    return { p, t, parts, have, copied, slices, runs };
  }).filter((r, i, all) => keepOnce(r, all, writer, current));
  const cur = rows.find((r) => r.p.n === hv) ?? null;
  if (cur) shown.current = cur;
  const card = cur ?? shown.current;
  const fill = (k, dirn = 'right') => (k === 'both' ? `linear-gradient(in oklch to ${dirn}, ${GOSPELS[sources[0]]?.color} 45%, ${GOSPELS[sources[1]]?.color} 55%)`
    : k === 'e' ? 'color-mix(in srgb, var(--ink) 22%, transparent)' : `color-mix(in srgb, ${GOSPELS[k].color} 85%, transparent)`);
  // A slice's color: where both sources feed it, both colors at once, one flowing into the other and bright;
  // where only one does, that source's color, quieter; reworded words a soft gray; the writer's own, nothing.
  const blend = ({ a, b, x, y, e }) => {
    const sh = x + y;
    if (!sh) return e > 0 ? `color-mix(in srgb, var(--mid, gray) ${Math.min(50, e * 7)}%, transparent)` : undefined;
    const tint = (g, pct) => `color-mix(in srgb, ${GOSPELS[g].color} ${Math.round(pct)}%, transparent)`;
    // Both sources: half and half, with a thin blended seam (as the words themselves read).
    if (b && x && y) { const al = Math.min(100, 70 + (sh / 9) * 30); return `linear-gradient(in oklch 90deg, ${tint(a, al)} 45%, ${tint(b, al)} 55%)`; }
    return tint(x ? a : b || a, Math.min(100, 40 + (sh / 9) * 50));
  };
  // A run's color: each source its own, both sources half and half, reworded a soft gray, the writer's own nothing.
  const runFill = ({ k, a, b }) => (k === 'a' ? `color-mix(in srgb, ${GOSPELS[a].color} 85%, transparent)`
    : k === 'b' ? `color-mix(in srgb, ${GOSPELS[b].color} 85%, transparent)`
    : k === 'c' ? `linear-gradient(in oklch 90deg, ${GOSPELS[a].color} 45%, ${GOSPELS[b].color} 55%)`
    : k === 'e' ? 'color-mix(in srgb, var(--mid, gray) 45%, transparent)' : undefined);
  const runMap = (rs, cls) => <span className={cls} aria-hidden="true">{rs.map((x, j) => <b key={j} className={x.k === '.' ? null : 'm'} style={{ flexGrow: x.n, background: runFill(x) }} />)}</span>;
  // A click answers at once: the passage is marked picked (its ring, briefly in the writer's color) in the bar alone, the browser paints
  // that, and only then does the new passage load, so the loading never holds up the feedback.
  const pick = (n) => {
    setPicked(n);
    glow(n);
    requestAnimationFrame(() => requestAnimationFrame(() => go(n)));
  };
  const enter = (i, n) => { setHv(n); swell(i); };
  const leave = () => { setHv(null); swell(null); };
  return (
    <div className="bookbar-wrap" ref={wrapRef}>
      <div ref={barRef} className={`bookbar${hv ? ' hov' : ''}`} style={{ '--wc': GOSPELS[writer].color }} onMouseLeave={leave} role="navigation" aria-label={`Every passage of ${GOSPELS[writer].name}`}>
        {rows.map(({ p, t, parts, slices, runs, have }, i) => (
          /* Every passage the same width; inside, its words as they run, start at the top. A passage none of the
             sources on the desk tell (all the writer's own here) is one slot too, not as wide as its word count. */
          <a key={p.n} href={`#${p.n}`} data-t={runs || !have.length ? 1 : t || 1} className={`bb-p${p.n === current ? ' cur' : ''}${p.n === picked && p.n !== current ? ' picked' : ''}${p.n === fresh ? ' fresh' : ''}${hv === p.n ? ' on' : ''}`} style={{ flexGrow: runs || !have.length ? 1 : t || 1 }}
            aria-label={`${p.refs[writer]} ${p.title}`} aria-current={p.n === current ? 'page' : undefined}
            onMouseEnter={() => enter(i, p.n)} onFocus={() => enter(i, p.n)} onBlur={leave}
            onClick={(e) => { e.preventDefault(); pick(p.n); }}>
            {/* Each passage in miniature, top to bottom; without slices (Kings & Chronicles), its totals stacked. */}
            {runs ? runMap(runs, 'bb-map bb-runs') : slices
              ? <span className="bb-map" aria-hidden="true">{slices.map((sl, j) => <b key={j} style={{ background: blend(sl) }} />)}</span>
              : <span className="bb-in" aria-hidden="true">{parts.map(([k, x]) => x > 0 && <i key={k} style={{ height: `${(100 * x) / (t || 1)}%`, background: fill(k, 'bottom') }} />)}</span>}
          </a>
        ))}
      </div>
      {/* The note: the passage's place and name, the same bands laid flat, and where the sources tell it. */}
      {createPortal(<div className={`bookbar-card${cur ? ' on' : ''}`} ref={noteRef} aria-live="polite">
        {card && (
          <>
            {card.runs ? runMap(card.runs, 'bc-map bb-runs') : card.slices && (
              <span className="bc-map" aria-hidden="true">
                {card.slices.map((sl, j) => <b key={j} style={{ background: blend(sl) }} />)}
              </span>
            )}
            {/* The book's spine beside its reference and the passage's title. */}
            <span className="bc-head" style={{ '--wc': GOSPELS[writer].color }}>
              <i className="bc-spine" aria-hidden="true" />
              <span className="bc-ht">
                <span className="bc-ref">{GOSPELS[writer].name} {card.p.refs[writer]}{card.t ? ` · ${card.t} words` : ''}</span>
                <span className="bc-title">{card.p.title}</span>
              </span>
            </span>
            {card.parts.length > 0 && (
              <span className="bc-strip" aria-hidden="true">
                {card.parts.map(([k, x]) => x > 0 && <i key={k} style={{ width: `${(100 * x) / (card.t || 1)}%`, background: fill(k) }} />)}
              </span>
            )}
            {card.have.length > 0 && (
              <span className="bc-srcs">
                {card.have.map((g) => <span key={g}><i style={{ background: GOSPELS[g].color }} />{GOSPELS[g].name} {card.p.refs[g]}</span>)}
              </span>
            )}
          </>
        )}
      </div>, document.body)}
    </div>
  );
}

// The synopsis lists some of a Gospel's text more than once: a long stretch set beside a short passage elsewhere
// (Luke's woes, 11:37–12:1, beside Mark's two verses on the scribes), or a passage repeated in a second place. On
// the whole-book bar that text would count twice, as a wide passage with little shared. So where two passages cover
// mostly the same verses of the writer's book, the bar keeps one: the one you're on, else the one sharing the most.
const verseAt = (c, v) => c * 1000 + v;
function keepOnce(r, all, writer, current) {
  const sp = r.p.span?.[writer];
  if (!sp) return true;
  const a0 = verseAt(sp[0], sp[1]), a1 = verseAt(sp[2], sp[3]);
  return !all.some((o) => {
    if (o === r) return false;
    const so = o.p.span?.[writer];
    if (!so) return false;
    const b0 = verseAt(so[0], so[1]), b1 = verseAt(so[2], so[3]);
    const lap = Math.min(a1, b1) - Math.max(a0, b0) + 1;
    if (lap <= 0 || lap < 0.5 * Math.min(a1 - a0 + 1, b1 - b0 + 1)) return false;
    // o wins: it's the one you're on, or (neither is) it shares more, or ties and comes first.
    if (o.p.n === current) return true;
    if (r.p.n === current) return false;
    return o.copied > r.copied || (o.copied === r.copied && all.indexOf(o) < all.indexOf(r));
  });
}

// Down the right edge of your page, a map of the whole passage that stays in view as you read: one sliver
// per Greek word, colored by where it came from, each verse sized to its share of the page. A frame marks
// the part of the page on screen. Hover a verse to mark it in the text; click to go to it.
function SideStrip({ verses, map, box, hv, setHv }) {
  const [spans, setSpans] = useState([]); // each verse's place on the page, as a fraction of the page
  const [view, setView] = useState(null); // the part of the page on screen, as fractions
  const [short, setShort] = useState(false); // the whole page fits on screen: no map needed
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    // The window you read through: the column itself when it scrolls on its own, else the screen under the header.
    const frame = () => {
      const col = el.closest('.par-col');
      if (col && getComputedStyle(col).overflowY === 'auto') {
        const c = col.getBoundingClientRect();
        return { top: c.top + (col.querySelector('.par-col-head')?.offsetHeight ?? 0), bottom: c.bottom };
      }
      return { top: rootPx('--top'), bottom: window.innerHeight };
    };
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const H = rect.height || 1;
      const f = frame();
      setShort(H < (f.bottom - f.top) * 0.8);
      setSpans([...el.querySelectorAll('[data-vk]')].map((n) => {
        const r = n.getClientRects();
        return r.length ? { k: n.dataset.vk, y: (r[0].top - rect.top) / H, h: (r[r.length - 1].bottom - r[0].top) / H } : null;
      }).filter(Boolean));
    };
    const onScroll = () => {
      const rect = el.getBoundingClientRect();
      const f = frame();
      const a = Math.max(0, (f.top - rect.top) / rect.height);
      const b = Math.min(1, (f.bottom - rect.top) / rect.height);
      setView(b > a ? { a, b } : null);
    };
    measure(); onScroll();
    const ro = new ResizeObserver(() => { measure(); onScroll(); });
    ro.observe(el);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', onScroll);
    return () => { ro.disconnect(); window.removeEventListener('scroll', onScroll, { capture: true }); window.removeEventListener('resize', onScroll); };
  }, [box, verses, map]);
  const look = (m) => {
    if (!m) return undefined;
    const c = GOSPELS[m.from?.[0]]?.color;
    if (m.from?.length > 1) return { background: `linear-gradient(to right, ${c} 50%, ${GOSPELS[m.from[1]].color} 50%)` };
    return { background: `color-mix(in srgb, ${c} ${m.cls === 'v' ? 80 : 32}%, transparent)` };
  };
  const go = (k) => box.current?.querySelector(`[data-vk="${k}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  const pct = (x) => `${(x * 100).toFixed(3)}%`;
  if (short) return null;
  return (
    <div className="vstrip" aria-hidden="true">
      <div className={`vs-map${hv ? ' hov' : ''}`} onMouseLeave={() => setHv(null)}>
        {view && <span className="vs-view" style={{ top: pct(view.a), height: pct(view.b - view.a) }} />}
        {spans.map((s) => {
          const v = verses.find((x) => `${x.c}:${x.v}` === s.k);
          if (!v) return null;
          return (
            <div key={s.k} className={`vs-verse${hv === s.k ? ' on' : ''}`} style={{ top: pct(s.y), height: pct(s.h) }}
              onMouseEnter={() => setHv(s.k)} onClick={() => go(s.k)} title={`${s.k}: go to this verse`}>
              {v.words.map((w, gi) => <i key={gi} style={look(wordMatch(v, gi, map))} />)}
              {hv === s.k && <b className="vs-label">{s.k}</b>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// One Gospel's text in the passage, highlighted by what was copied.
function Column({ verses, map, gospel, isWriter, strip = true, script = 'en', ilin = false }) {
  const tip = useTooltip();
  const greek = script !== 'en'; // the original words (Greek or Hebrew), not the BSB English
  const hebrew = script === 'he';
  const color = (m) => (m ? GOSPELS[isWriter ? m.from?.[0] : gospel]?.color : undefined);
  // A word that came from two sources at once wears both their colors, split top and bottom.
  const both = (m) => isWriter && m?.from?.length > 1;
  const look = (m) => (both(m) ? { '--c': color(m), '--c2': GOSPELS[m.from[1]].color, '--cw': GOSPELS[gospel].color } : { '--c': color(m) });
  // In English, a word the BSB renders the same on both sides reads as the same word, whatever its Greek form.
  const cls = (m) => (m ? `pm pm-${!greek && m.en ? 'v' : m.cls}${both(m) ? ' pm-both' : ''}` : '');
  const describe = (m) => {
    if (!m) return isWriter ? 'Your own words' : 'Not used by the writer';
    const from = isWriter ? m.from.map((s) => GOSPELS[s].name).join(' and ') : null;
    if (m.cls === 'v') return isWriter ? `Shared word for word with ${from}${m.from.length > 1 ? ' (both have it)' : ''}` : 'Shared word for word with the writer';
    if (m.cls === 'w') return isWriter ? `Another word for what ${from} says` : 'The writer says this with another word';
    const how = verses[0]?.b ? 'a form or a spelling' : 'a tense, a case'; // Hebrew passages carry their book (b)
    return isWriter ? `Same word as ${from}, in another form (${how})` : `Shared with the writer, in another form (${how})`;
  };

  const box = useRef(null);
  const [hv, setHv] = useState(null);
  return (
    <div className="par-text-wrap" ref={box}>
    {isWriter && strip && <SideStrip verses={verses} map={map} box={box} hv={hv} setHv={setHv} />}
    <div className={`par-text${greek ? ' greek' : ''}${hebrew ? ' hebrew' : ''}${greek && ilin ? ' par-ilin' : ''}`} lang={hebrew ? 'he' : greek ? 'grc' : 'en'} dir={hebrew ? 'rtl' : undefined}>
      {verses.map((v) => (
        <span key={`${v.c}:${v.v}`} data-vk={isWriter ? `${v.c}:${v.v}` : undefined} className={isWriter && hv === `${v.c}:${v.v}` ? 'vs-hl' : undefined}>
          <span className="vn">{v.c}:{v.v}</span>
          {greek
            ? v.words.map((w, gi) => {
              const m = wordMatch(v, gi, map);
              return (
                <span key={gi}>
                  {gi > 0 && !v.words[gi - 1].g.endsWith('־') && ' '}
                  <span className={cls(m)} style={look(m)} data-k={`${gospel}:${v.o + gi}`}
                    onMouseEnter={(e) => tip.show(e.currentTarget, <>{!hebrew && <div className="tip-m">{pronounce(w.g)}</div>}<div className="tip-e">“{gloss(w.e)}”</div><div>{describe(m)}</div></>)}
                    onMouseLeave={tip.hide}>{ilin ? <><span className="pi-g">{w.g}</span><span className="pi-e" lang="en">{gloss(w.e)}</span></> : w.g}</span>
                </span>
              );
            })
            : v.chunks.map((c, ci) => {
              if (c.m == null) return <span key={ci}>{ci > 0 && ' '}{c.pre}{c.t}{c.p}</span>; // English with no Hebrew behind it
              const m = chunkMatch(v, c, map);
              const ids = [c.m, ...(c.g ?? [])].sort((a, b) => a - b);
              return (
                <span key={ci}>
                  {ci > 0 && ' '}{c.pre}
                  <span className={cls(m)} style={look(m)} data-k={ids.map((x) => `${gospel}:${v.o + x}`).join(' ')}
                    onMouseEnter={(e) => tip.show(e.currentTarget, <>
                      <div className="tip-g" lang={verses[0]?.b ? 'he' : 'grc'} dir={verses[0]?.b ? 'rtl' : undefined}>{ids.map((x) => v.words[x].g).join(' ')}</div>
                      {!verses[0]?.b && <div className="tip-m">{ids.map((x) => pronounce(v.words[x].g)).join(' ')}</div>}
                      <div>{describe(m)}</div>
                    </>)}
                    onMouseLeave={tip.hide}>{c.t}</span>
                  {c.p}
                </span>
              );
            })}{' '}
        </span>
      ))}
      <Tooltip state={tip.state} />
    </div>
    </div>
  );
}

// Which words are tied to which: the writer's word <-> the source word it came from.
// Keys look like "mk:12" (Gospel and Greek word index within the passage).
function linkWords(passage, writer, sources) {
  const links = new Map();
  const add = (a, b) => { if (!links.has(a)) links.set(a, new Set()); links.get(a).add(b); };
  for (const s of sources) {
    const key = passage.pairs[`${writer}|${s}`] ? `${writer}|${s}` : `${s}|${writer}`;
    const writerFirst = key.startsWith(writer);
    for (const [a, b] of passage.pairs[key] ?? []) {
      const [wi, si] = writerFirst ? [a, b] : [b, a];
      add(`${writer}:${wi}`, `${s}:${si}`);
      add(`${s}:${si}`, `${writer}:${wi}`);
    }
  }
  return links;
}

// Hover (or tap) a copied word and its partners light up in every book on the desk:
// on your page, the source words it came from; in a source, where your page used it
// and the matching words in any other source.
function useLinkedHighlight(deskRef, links, onPin) {
  const pinned = useRef(null);
  const clear = () => { deskRef.current?.querySelectorAll('.lit, .lit-self').forEach((el) => el.classList.remove('lit', 'lit-self', 'pinned')); deskRef.current?.classList.remove('lighting'); };
  const light = (el) => {
    clear();
    const own = el?.dataset.k?.split(' ') ?? [];
    if (!links || !own.some((k) => links.has(k))) return;
    const hot = new Set();
    for (const k of own) {
      for (const n of links.get(k) ?? []) {
        hot.add(n);
        for (const n2 of links.get(n) ?? []) hot.add(n2); // a source word -> the writer -> the other source
      }
    }
    own.forEach((k) => hot.delete(k));
    el.classList.add('lit-self');
    deskRef.current.classList.add('lighting');
    deskRef.current.querySelectorAll('[data-k]').forEach((x) => {
      if (x !== el && x.dataset.k.split(' ').some((k) => hot.has(k))) x.classList.add('lit');
    });
  };
  const target = (e) => e.target.closest?.('[data-k]');
  return {
    onMouseOver: (e) => { if (!pinned.current) light(target(e)); },
    onMouseLeave: () => { if (!pinned.current) clear(); },
    onClick: (e) => {
      // Taps (phones, tablets) keep the highlight until you tap elsewhere.
      const el = target(e);
      if (el && el !== pinned.current && el.classList.contains('pm')) { pinned.current = el; light(el); el.classList.add('pinned'); alignMatches(deskRef.current, el); }
      else { pinned.current = null; clear(); }
      onPin?.();
    },
  };
}

// Each Gospel scrolls on its own (wide screens): clicking a word glides the other columns until the first of
// its partners sits level with it, so the three read across. A column that can't scroll that far stops at its end.
function alignMatches(desk, el) {
  if (!desk || !el) return;
  const y = el.getBoundingClientRect().top;
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const col of desk.querySelectorAll('.par-col')) {
    if (col.contains(el) || getComputedStyle(col).overflowY !== 'auto') continue;
    const hit = col.querySelector('.lit');
    if (!hit) continue;
    const d = hit.getBoundingClientRect().top - y;
    if (Math.abs(d) > 2) col.scrollBy({ top: d, behavior: smooth ? 'smooth' : 'auto' });
  }
}


// Shorter columns stay in view while the tallest one scrolls (see .par-col in index.css):
// each column's height goes into --colh, so a column taller than the screen pins by its bottom.
function useColumnHeights(deskRef, passage) {
  useEffect(() => {
    const cols = [...(deskRef.current?.querySelectorAll('.par-col') ?? [])];
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) e.target.style.setProperty('--colh', `${e.target.offsetHeight}px`);
    });
    cols.forEach((c) => ro.observe(c));
    return () => ro.disconnect();
  }, [deskRef, passage]);
}

// After you click a word, a column whose matching words are all off screen gets a small
// "Match above / below" tag; clicking it scrolls the match into view.
function useOffscreenMatches(deskRef, pin) {
  const [jumps, setJumps] = useState({});
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const desk = deskRef.current;
      const out = {};
      if (desk?.querySelector('.pinned')) {
        const top = rootPx('--top') + rootPx('--phead');
        for (const col of desk.querySelectorAll('.par-col')) {
          const hits = [...col.querySelectorAll('.lit')];
          if (!hits.length) continue;
          const head = col.querySelector('.par-col-head')?.getBoundingClientRect().bottom ?? top;
          const floor = Math.max(top, head);
          const ceil = Math.min(innerHeight, col.getBoundingClientRect().bottom);
          if (hits.some((el) => { const r = el.getBoundingClientRect(); return r.bottom > floor && r.top < ceil; })) continue;
          const first = hits[0];
          out[col.dataset.g] = { dir: first.getBoundingClientRect().top < floor ? 'up' : 'down', el: first };
        }
      }
      setJumps((prev) => (JSON.stringify(Object.entries(prev).map(([k, v]) => [k, v.dir])) === JSON.stringify(Object.entries(out).map(([k, v]) => [k, v.dir])) ? prev : out));
    };
    const soon = () => { if (!raf) raf = requestAnimationFrame(check); };
    check();
    addEventListener('scroll', soon, { passive: true, capture: true });
    addEventListener('resize', soon);
    return () => { removeEventListener('scroll', soon, { capture: true }); removeEventListener('resize', soon); cancelAnimationFrame(raf); };
  }, [deskRef, pin]);
  return jumps;
}

