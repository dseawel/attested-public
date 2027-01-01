import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { load, useJsonMany } from '../hooks/useData.js';
import { GOSPELS } from '../data/gospels.js';
import { analyze } from '../lib/parallels.js';
import { replaceRoute } from '../hooks/useHashRoute.js';
import { gloss } from '../lib/evidence.js';
import { pronounce } from '../lib/pronounce.js';
import { useTooltip } from '../hooks/useTooltip.js';
import Tooltip from './Tooltip.jsx';
import { takeShowcase } from '../lib/showcase.js';
import { editor, knock, useEditor } from '../lib/editor.js';
import Loader from './Loader.jsx';

// Gospel Parallels on wide screens: every Gospel on the desk as one continuous scroll, the whole book, each in its
// own order. Choosing a passage glides every scroll to it without leaving the page; clicking a word slides its
// partners level with it; reading on in your own Gospel moves the passage above along with you.
//
// Text comes from the whole-book files (parallels/book-xx.json); which words were taken from which source comes
// from the passage files, loaded in the background and keyed here by verse and word (`mk:4:14:3`), so a match
// found in any passage lights up wherever its words are.

const gk = (g, c, v, i) => `${g}:${c}:${v}:${i}`;
// Samuel–Kings and Chronicles span several books: there a chapter number carries its book, as in the passage
// spans (book index × 1000 + chapter).
const OT_BOOKS = ['1-samuel', '2-samuel', '1-kings', '2-kings', '1-chronicles', '2-chronicles'];
const OT_NAMES = ['1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles'];
const chapterOf = (v) => (v.b ? OT_BOOKS.indexOf(v.b) * 1000 + v.c : v.c);
const RANK = { v: 2, e: 1, w: 0.5 };
// The word a passage opens on when you come from the reader: the start of the longest stretch of shared wording near
// the top, weighted toward words both sources share, and not a little word like "and" or "the".
// Chosen by hand where wanted: the first story opens on "A voice of one calling in the wilderness".
const CHOSEN = { 1: { lk: 'lk:3:4:8', mt: 'mt:3:3:9', mk: 'mk:1:3:0' } };
const LITTLE = new Set(['G2532', 'G3588', 'G1161', 'G1722', 'G1519', 'G846', 'G3754', 'G1063', 'G3767', 'G2443', 'G1537', 'G575', 'G4314', 'G1909', 'G3756', 'G3361']);
function bestWord(verses, writer, mw, links) {
  const ws = [];
  for (const v of verses) v.words.forEach((w, i) => ws.push({ k: gk(writer, chapterOf(v), +v.v, i), little: LITTLE.has(w.s) }));
  const weight = (x) => {
    const m = mw.get(x.k);
    if (!m || !links.get(x.k)?.size) return 0;
    return (m.cls === 'v' ? 1 : 0.5) * (m.from.length > 1 ? 2 : 1) * (x.little ? 0.4 : 1);
  };
  const w = ws.map(weight);
  let best = null, top = -Infinity;
  for (let i = 0; i < ws.length; i++) {
    if (!w[i] || ws[i].little) continue;
    // The stretch from here: shared words, allowing a single unshared word between them.
    let run = 0, gap = 0;
    for (let j = i; j < ws.length && gap < 2; j++) { if (w[j]) { run += w[j]; gap = 0; } else gap++; }
    const starts = !w[i - 1] ? 1 : 0.7; // the start of a stretch, not partway into one
    const both = mw.get(ws[i].k).from.length > 1 ? 1.5 : 1;
    const score = run * starts * both - i * 0.12; // nearer the top is better
    if (score > top) { top = score; best = ws[i].k; }
  }
  return best;
}
export default function GpScrolls({ index, passageId, writer, sources, cols, script, ilin = false, size = 2, onPin, heads, deskRef, dir = 'parallels', step = false }) {
  // Words in every loaded passage: who matches whom, and how.
  const [groups, setGroups] = useState({});
  useEffect(() => {
    let live = true;
    const n = Math.max(...index.passages.map((p) => p.g)) + 1;
    const cur = index.passages.find((p) => p.n === passageId)?.g ?? 0;
    // The current passage's file first, then the rest, nearest first.
    const order = [...Array(n).keys()].sort((a, b) => Math.abs(a - cur) - Math.abs(b - cur));
    // Two steps, so the books redraw twice, not once per file. A file that fails only leaves its passages unmarked.
    const get = (g) => load(`${dir}/g-${String(g).padStart(2, '0')}.json`).then((d) => [g, d], () => [g, null]);
    get(order[0]).then(([g, d]) => {
      if (live) setGroups({ [g]: d ?? {} });
      return Promise.all(order.slice(1).map(get));
    }).then((rest) => { if (live && rest) setGroups((x) => ({ ...x, ...Object.fromEntries(rest.map(([g, d]) => [g, d ?? {}])) })); });
    return () => { live = false; };
  }, [index, dir]); // eslint-disable-line react-hooks/exhaustive-deps

  const books = useJsonMany(cols.map((g) => `${dir}/book-${g}.json`));
  const text = books.data ? Object.fromEntries(cols.map((g, i) => [g, books.data[i]])) : null;

  // Matches, keyed by word: the writer's (with which sources), each source's, and the links between them.
  // Also, for each source written after another source (Matthew, when Mark → Matthew → Luke): what it took from
  // the earlier ones (mu), shown under its words as an underline in their colors.
  const { mw, ms, links, mu } = useMemo(() => {
    const mw = new Map(), ms = Object.fromEntries(sources.map((s) => [s, new Map()])), links = new Map();
    const mu = Object.fromEntries(sources.map((s) => [s, new Map()]));
    const passages = index.passages.filter((p) => p.refs[writer] && groups[p.g]?.[p.f]);
    for (const meta of passages) {
      const p = groups[meta.g][meta.f];
      const have = sources.filter((s) => p.cols[s]);
      if (!have.length) continue;
      const keyOf = {}; // gospel -> word index in the passage -> word key
      for (const g of [writer, ...have]) {
        const m = new Map();
        for (const v of p.cols[g]) v.words.forEach((_, i) => m.set(v.o + i, gk(g, chapterOf(v), +v.v, i)));
        keyOf[g] = m;
      }
      const r = analyze(p, writer, have);
      for (const s of have) {
        const earlier = have.filter((x) => sources.indexOf(x) < sources.indexOf(s));
        if (!earlier.length) continue;
        for (const [wi, x] of analyze(p, s, earlier).forWriter) {
          const k = keyOf[s].get(wi);
          if (k && !mu[s].has(k)) mu[s].set(k, x.from);
        }
      }
      for (const [wi, x] of r.forWriter) {
        const k = keyOf[writer].get(wi);
        const cur = mw.get(k);
        if (!cur || RANK[x.cls] > RANK[cur.cls]) mw.set(k, x);
      }
      for (const s of have) {
        for (const [si, cls] of r.forSource[s]) { const k = keyOf[s].get(si); if (!ms[s].has(k)) ms[s].set(k, cls); }
        const key = p.pairs[`${writer}|${s}`] ? `${writer}|${s}` : `${s}|${writer}`;
        const wFirst = key.startsWith(writer);
        for (const [a, b] of p.pairs[key] ?? []) {
          const [wi, si] = wFirst ? [a, b] : [b, a];
          const kw = keyOf[writer].get(wi), ks = keyOf[s].get(si);
          if (!kw || !ks) continue;
          if (!links.has(kw)) links.set(kw, new Set());
          if (!links.has(ks)) links.set(ks, new Set());
          links.get(kw).add(ks); links.get(ks).add(kw);
        }
      }
    }
    return { mw, ms, links, mu };
  }, [groups, writer, sources.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  // Where each passage starts in each Gospel: a heading before its first verse.
  const starts = useMemo(() => {
    const out = Object.fromEntries(cols.map((g) => [g, new Map()]));
    for (const p of index.passages) {
      for (const g of cols) {
        const s = p.span?.[g];
        if (!s) continue;
        const k = `${s[0]}:${s[1]}`;
        if (!out[g].has(k)) out[g].set(k, []);
        out[g].get(k).push(p);
      }
    }
    return out;
  }, [index, cols.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  const tip = useTooltip();
  const [missing, setMissing] = useState({});

  // Choosing a passage: every scroll glides to it. A Gospel without it stays where it is and says so.
  const showcase = useRef(null); // open on the passage's key word, lit (see below)
  if (showcase.current == null) showcase.current = takeShowcase() === passageId;
  const steering = useRef(0); // while we scroll the columns ourselves, reading position doesn't change the passage

  // The column headers stay one height, so the books start level. If any book's name and reference don't fit on one
  // line (Greek names are longer), every header goes to two lines: name above, reference below, the book's bar beside
  // both. Then each header is padded so all their bottoms line up.
  useEffect(() => {
    const desk = deskRef.current;
    if (!desk) return undefined;
    let raf = 0;
    const fit = () => {
      raf = 0;
      const heads = [...desk.querySelectorAll('.par-col[data-g] > .par-col-head')];
      const present = heads.filter((hd) => !hd.parentElement.classList.contains('absent')); // a narrowed book doesn't decide the layout
      if (!heads.length) return;
      // Measured on one line (the class comes off and back on before anything is drawn): does any header wrap?
      desk.classList.remove('heads2');
      for (const hd of heads) hd.style.minHeight = '';
      const tight = present.some((hd) => {
        const h2 = hd.querySelector('h2');
        const name = h2.querySelector('.gname');
        const below = name?.getBoundingClientRect().bottom ?? 0; // a part that starts below the name has wrapped
        return [...h2.querySelectorAll('.ref, .role-you, .role-try')].some((x) => x.getBoundingClientRect().top >= below - 2);
      });
      desk.classList.toggle('heads2', tight);
      // All the headers measured, then all padded: padding one before measuring the next lays out the desk again.
      const bottoms = heads.map((hd) => hd.getBoundingClientRect().bottom);
      const tall = heads.map((hd) => hd.offsetHeight);
      const bottom = Math.max(...bottoms);
      heads.forEach((hd, i) => {
        const gap = Math.ceil(bottom - bottoms[i] - 0.05);
        if (gap > 0) hd.style.minHeight = `${tall[i] + gap}px`;
      });
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(fit); };
    // Only a change of width can rewrap a header. A ResizeObserver also reports once as soon as it starts watching,
    // and the desk grows taller whenever its text redraws; answering either would fit the headers a second time.
    let seen = null;
    const ro = new ResizeObserver(([e]) => {
      const w = e.contentRect.width;
      if (seen != null && w !== seen) ask();
      seen = w;
    });
    ro.observe(desk);
    ask();
    document.fonts?.ready.then(ask);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); };
  }, [deskRef, script, ilin, passageId, writer, !!text]); // eslint-disable-line react-hooks/exhaustive-deps
  // Every book scrolls to a passage's heading (or says it doesn't tell it).
  const bringUp = (pid, instant) => {
    const desk = deskRef.current;
    if (!desk) return;
    const miss = {};
    steering.current = Date.now();
    for (const col of desk.querySelectorAll('.par-col[data-g]')) {
      const h = col.querySelector(`[data-ph~="${pid}"]`);
      if (!h) { miss[col.dataset.g] = true; continue; }
      const head = col.querySelector('.par-col-head')?.offsetHeight ?? 0;
      const top = h.getBoundingClientRect().top - col.getBoundingClientRect().top + col.scrollTop - head - 4;
      // Glide when the passage is near; jump when it's far (a long glide through a whole Gospel just blurs past).
      const near = Math.abs(top - col.scrollTop) < col.clientHeight * 1.5;
      col.scrollTo({ top, behavior: instant || !near ? 'auto' : 'smooth' });
    }
    setMissing(miss);
  };
  const fromScroll = useRef(null);
  const first = useRef(true);
  const flashT = useRef(0); // the heading glow after a passage is chosen
  const lastScript = useRef(`${script}|${size}`);
  useEffect(() => {
    const desk = deskRef.current;
    if (!desk || !text) return;
    // A new language or text size redraws the books at new heights: put everyone back at the current passage, instantly.
    const relang = lastScript.current !== `${script}|${size}`;
    lastScript.current = `${script}|${size}`;
    if (!relang && fromScroll.current === passageId) { fromScroll.current = null; return; }
    if (!relang) showcase.current = true; // a passage chosen (not read into): it opens on its key word, lit
    const moved = !relang && !first.current;
    bringUp(passageId, first.current || relang);
    first.current = false;
    // A passage chosen: once the page has scrolled to it, its heading in your own Gospel lights up in that Gospel's
    // color, then fades, so you can see where it landed.
    if (moved) {
      clearTimeout(flashT.current);
      // Found when it fires, not now: the passage's text may still be drawing (then it looks again, briefly).
      let tries = 0;
      const glow = () => {
        const col = deskRef.current?.querySelector('.par-col.page');
        const h = col?.querySelector(`.sc-ph[data-ph~="${passageId}"]`);
        if (!h) { if (++tries < 8) flashT.current = setTimeout(glow, 80); return; }
        h.style.setProperty('--fc', GOSPELS[col.dataset.g]?.color ?? 'var(--tool)');
        // The heading, and the verse range in the column's own header (it just changed too), glow together.
        const lit = [h, col.querySelector('.par-col-head .ref')].filter(Boolean);
        for (const x of lit) { x.style.setProperty('--fc', h.style.getPropertyValue('--fc')); x.classList.remove('ph-flash'); }
        void h.offsetWidth; // restart the glow if it's still running
        lit.forEach((x) => x.classList.add('ph-flash'));
        flashT.current = setTimeout(() => lit.forEach((x) => x.classList.remove('ph-flash')), 2300);
      };
      flashT.current = setTimeout(glow, 0);
    }
  }, [passageId, !!text, script, size]); // eslint-disable-line react-hooks/exhaustive-deps

  // The current passage's headings stand out (set directly, so the books don't redraw as you read on).
  useEffect(() => {
    const desk = deskRef.current;
    if (!desk || !text) return;
    desk.querySelectorAll('.sc-ph.on').forEach((h) => h.classList.remove('on'));
    desk.querySelectorAll(`[data-ph~="${passageId}"]`).forEach((h) => h.classList.add('on'));
  }, [passageId, !!text, mw]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reading on in your own Gospel: the passage at the top of your page becomes the current one.
  useEffect(() => {
    const desk = deskRef.current;
    const col = desk?.querySelector('.par-col.page');
    if (!col || !text) return undefined;
    let raf = 0;
    const check = () => {
      raf = 0;
      if (Date.now() - steering.current < 900) return;
      const head = col.querySelector('.par-col-head')?.offsetHeight ?? 0;
      const line = col.getBoundingClientRect().top + head + col.clientHeight * 0.25;
      let cur = null;
      for (const h of col.querySelectorAll('[data-ph]')) {
        if (h.getBoundingClientRect().top <= line) cur = h; else break;
      }
      const ids = cur?.dataset.ph.split(' ') ?? [];
      const n = ids.includes(passageId) ? passageId : ids[0];
      if (n && n !== passageId) {
        fromScroll.current = n;
        setMissing({});
        replaceRoute({ tool: 'parallels', passage: n, writer });
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
    col.addEventListener('scroll', onScroll, { passive: true });
    return () => { col.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, [passageId, writer, !!text]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep in step: scroll one book and the others keep pace, passage by passage. The book you're scrolling (the
  // one you last wheeled, dragged, touched or pressed a key in) leads; the reading line, a quarter of the way
  // down, sits the same fraction of the way through its passage in every book. A book that lacks the passage
  // waits at the end of the last one it shares. Columns are moved by setting scrollTop, which restyles nothing.
  useEffect(() => {
    const desk = deskRef.current;
    if (!desk || !text || !step) return undefined;
    let lead = null; let leadUntil = 0; let raf = 0; let dragging = null;
    let maps = null; // per column: its headings, in order, as { ids, top } in the column's own coordinates
    const columns = () => [...desk.querySelectorAll('.par-col[data-g]:not(.off)')];
    const mapOf = (col) => {
      maps ??= new Map();
      if (!maps.has(col)) {
        const base = col.getBoundingClientRect().top - col.scrollTop;
        maps.set(col, [...col.querySelectorAll('[data-ph]')].map((h) => ({ ids: h.dataset.ph.split(' '), top: h.getBoundingClientRect().top - base })));
      }
      return maps.get(col);
    };
    const lineOf = (col) => (col.querySelector('.par-col-head')?.offsetHeight ?? 0) + col.clientHeight * 0.25;
    // Where a column's reading line is: which heading it's under, and how far through to the next.
    const where = (col) => {
      const hs = mapOf(col);
      const y = col.scrollTop + lineOf(col);
      let i = -1;
      for (let j = 0; j < hs.length && hs[j].top <= y; j++) i = j;
      if (i < 0) return null;
      const end = hs[i + 1]?.top ?? col.scrollHeight;
      return { i, f: Math.min(1, Math.max(0, (y - hs[i].top) / Math.max(1, end - hs[i].top))) };
    };
    const follow = () => {
      raf = 0;
      if (!lead || Date.now() - steering.current < 900) return;
      const at = where(lead);
      if (!at) return;
      const from = mapOf(lead);
      for (const col of columns()) {
        if (col === lead) continue;
        const hs = mapOf(col);
        // This passage in the other book; else the last earlier one it shares, held at its end.
        let k = -1; let f = at.f;
        for (let i = at.i; i >= 0 && k < 0; i--) {
          k = hs.findIndex((h) => h.ids.some((id) => from[i].ids.includes(id)));
          if (k >= 0 && i < at.i) f = 1;
        }
        if (k < 0) continue;
        const end = hs[k + 1]?.top ?? col.scrollHeight;
        const top = Math.round(hs[k].top + f * (end - hs[k].top) - lineOf(col));
        if (Math.abs(col.scrollTop - top) > 1) col.scrollTop = top;
      }
    };
    const take = (e) => { const col = e.target.closest?.('.par-col[data-g]'); if (col) { lead = col; leadUntil = Date.now() + 1200; } };
    const down = (e) => { take(e); dragging = lead; };
    const up = () => { if (dragging) leadUntil = Date.now() + 600; dragging = null; };
    const onScroll = (e) => {
      if (e.target !== lead || (!dragging && Date.now() > leadUntil)) return;
      if (!dragging) leadUntil = Date.now() + 1200; // momentum scrolling keeps the lead
      if (!raf) raf = requestAnimationFrame(follow);
    };
    const reset = () => { maps = null; };
    const ro = new ResizeObserver(reset);
    ro.observe(desk);
    desk.querySelectorAll('.par-text').forEach((t) => ro.observe(t));
    desk.addEventListener('wheel', take, { passive: true });
    desk.addEventListener('touchstart', take, { passive: true });
    desk.addEventListener('keydown', take);
    desk.addEventListener('pointerdown', down);
    addEventListener('pointerup', up);
    desk.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      ro.disconnect(); cancelAnimationFrame(raf);
      desk.removeEventListener('wheel', take); desk.removeEventListener('touchstart', take); desk.removeEventListener('keydown', take);
      desk.removeEventListener('pointerdown', down); removeEventListener('pointerup', up);
      desk.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [step, !!text, script, writer, sources.join()]); // eslint-disable-line react-hooks/exhaustive-deps

  // Hover or click a word: its partners light up; a click also slides them level with it.
  const lit = useRef([]);
  const edit = useEditor().on;
  const pinned = useRef(null);
  // Each word key → its spans, built once per drawing of the books (a selector search over every span was
  // taking seconds per hover).
  const keyIndex = useRef(null);
  useEffect(() => { keyIndex.current = null; }, [text, script, mw, ms, writer]);
  const spansFor = (k) => {
    if (!keyIndex.current) {
      const m = new Map();
      for (const x of deskRef.current?.querySelectorAll('[data-k]') ?? []) {
        for (const kk of x.dataset.k.split(' ')) { const a = m.get(kk); if (a) a.push(x); else m.set(kk, [x]); }
      }
      keyIndex.current = m;
    }
    return keyIndex.current.get(k) ?? [];
  };
  // Unlike the single-passage desk, the other words don't dim: restyling 40,000 words took seconds a hover.
  const clear = () => { lit.current.forEach((x) => x.classList.remove('lit', 'lit-self', 'pinned')); lit.current = []; };
  const light = (el) => {
    clear();
    if (!el) return;
    const own = el.dataset.k.split(' ');
    const hot = new Set();
    for (const k of own) for (const n of links.get(k) ?? []) { hot.add(n); for (const n2 of links.get(n) ?? []) hot.add(n2); }
    own.forEach((k) => hot.delete(k));
    if (!hot.size) return;
    el.classList.add('lit-self');
    lit.current.push(el);
    for (const k of hot) {
      for (const x of spansFor(k)) { if (x !== el && x.isConnected) { x.classList.add('lit'); lit.current.push(x); } }
    }
  };
  // The books redraw as more passages' matches load (and React rewrites a span's class when its match changes),
  // which wipes the highlight; and a word clicked before its passage's matches arrived had nothing to light. So
  // whenever the matches change, light the pinned word again, and if it was clicked a moment ago, line up again.
  const pinnedAt = useRef(0);
  useEffect(() => {
    const el = pinned.current;
    if (!el) return;
    if (!el.isConnected) { pinned.current = null; return; }
    light(el);
    el.classList.add('pinned');
    if (Date.now() - pinnedAt.current < 4000) { steering.current = Date.now(); alignTo(deskRef.current, el); }
  }, [links, mw, ms]); // eslint-disable-line react-hooks/exhaustive-deps
  // Switching between English and Greek, or the English under the Greek, redraws every book at new heights: the
  // word you'd chosen comes back into view, chosen, with its partners lined up beside it again.
  const relaidFor = useRef(`${script}|${ilin}|${size}`);
  useEffect(() => {
    const now = `${script}|${ilin}|${size}`;
    if (relaidFor.current === now) return;
    relaidFor.current = now;
    const k = pinned.current?.dataset.k?.split(' ')[0];
    if (!k) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      keyIndex.current = null;
      const found = spansFor(k);
      const el = found.find((e) => e.closest('.par-col.page')) ?? found[0];
      const col = el?.closest('.par-col');
      if (!el || !col) return;
      steering.current = Date.now();
      col.scrollTop += el.getBoundingClientRect().top - col.getBoundingClientRect().top - col.clientHeight / 3;
      pinned.current = el; pinnedAt.current = Date.now(); light(el); el.classList.add('pinned');
      for (const ms of [150, 700]) setTimeout(() => { if (pinned.current === el) { steering.current = Date.now(); alignTo(deskRef.current, el); } }, ms);
    }));
  }, [script, ilin, size]); // eslint-disable-line react-hooks/exhaustive-deps

  // Each passage you choose (or arrive at from the reader) opens on its key word, already chosen and lit in every
  // book: it shows what clicking a word does, and where the retelling turns on the same thing.
  useEffect(() => {
    if (!showcase.current) return;
    const meta = index.passages.find((x) => x.n === passageId);
    const p = meta && groups[meta.g]?.[meta.f];
    if (!p?.cols[writer]) return;
    // The passage's key word (pipeline/parallels2.py: a shared noun in the thick of shared wording), else the
    // start of its longest shared stretch.
    const f = p.focus?.[writer];
    const k = CHOSEN[passageId]?.[writer] ?? (f ? gk(writer, f[0], f[1], f[2]) : bestWord(p.cols[writer], writer, mw, links));
    const col = deskRef.current?.querySelector('.par-col.page');
    const h = col?.querySelector(`[data-ph~="${passageId}"]`);
    // The passage's title at the very top of your page, and the word it opens on the first shared word under it that
    // fits on the screen (else the key word); the other books then line up beside that word, titles or not.
    let el = null;
    if (col && h) {
      const head = col.querySelector('.par-col-head')?.offsetHeight ?? 0;
      col.scrollTop += h.getBoundingClientRect().top - col.getBoundingClientRect().top - head - 4;
      const bottom = col.getBoundingClientRect().bottom - 24;
      for (const x of col.querySelectorAll('[data-k], [data-ph]')) {
        if (x.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING) continue; // before the title
        if (x.dataset.ph != null) { if (x !== h) break; continue; } // the next passage begins
        if (x.getBoundingClientRect().top > bottom) break; // past the screen
        if (/\bpm\b/.test(x.className) && x.dataset.k.split(' ').some((kk) => links.get(kk)?.size)) { el = x; break; }
      }
    }
    if (!el) {
      el = k && spansFor(k)[0];
      if (!el) return;
      const c = el.closest('.par-col');
      if (!h) c.scrollTop += el.getBoundingClientRect().top - c.getBoundingClientRect().top - c.clientHeight / 3;
      else if (el.getBoundingClientRect().top > c.getBoundingClientRect().bottom - 24) c.scrollTop += el.getBoundingClientRect().top - c.getBoundingClientRect().bottom + c.clientHeight / 3;
    }
    showcase.current = false;
    pinned.current = el; pinnedAt.current = Date.now(); light(el); el.classList.add('pinned');
    steering.current = Date.now();
    // After the page's own scroll has settled (the other books keep pace with it), line them up on the phrase.
    for (const ms of [250, 900]) setTimeout(() => { if (pinned.current === el) { steering.current = Date.now(); alignTo(deskRef.current, el); } }, ms);
  }, [links, text, groups, passageId]); // eslint-disable-line react-hooks/exhaustive-deps
  const target = (e) => e.target.closest?.('[data-k]');
  const word = (k) => {
    const [g, c, v, i] = k.split(':');
    const verse = text?.[g]?.find((x) => x.c === +c && x.v === +v);
    return verse?.w[+i];
  };
  const describe = (k) => {
    const g = k.split(':')[0];
    if (g === writer) {
      const m = mw.get(k);
      if (!m) return 'Your own words';
      const from = m.from.map((s) => GOSPELS[s].name).join(' and ');
      return m.cls === 'v' ? `Shared word for word with ${from}` : m.cls === 'w' ? `Another word for what ${from} says` : `Same word as ${from}, in another form`;
    }
    const m0 = ms[g]?.get(k);
    const cls = typeof m0 === 'string' ? m0 : m0?.cls;
    return !cls ? 'Not used by the writer' : cls === 'v' ? 'Shared word for word with the writer' : cls === 'w' ? 'The writer says this with another word' : 'Shared with the writer, in another form';
  };
  const events = {
    onMouseOver: (e) => {
      const el = target(e);
      if (!el) return;
      if (!pinned.current) light(el);
      const ks = el.dataset.k.split(' ');
      const ws = ks.map(word).filter(Boolean);
      const heb = dir !== 'parallels';
      tip.show(el, <>
        {script === 'en' && <div className="tip-g" lang={heb ? 'he' : 'grc'} dir={heb ? 'rtl' : undefined}>{ws.map((w) => w[0]).join(' ')}</div>}
        {!heb && <div className="tip-m">{ws.map((w) => pronounce(w[0])).join(' ')}</div>}
        {script !== 'en' && ws[0] && <div className="tip-e">“{gloss(ws[0][1])}”</div>}
        <div>{describe(ks[0])}</div>
      </>);
    },
    onMouseOut: (e) => { if (target(e)) tip.hide(); },
    onMouseLeave: () => { if (!pinned.current) clear(); },
    onClick: (e) => {
      // The editor: Cmd-click (Ctrl on Windows) selects a word, and does nothing else.
      if (edit && (e.metaKey || e.ctrlKey)) {
        const w = e.target.closest?.('[data-k], [data-ek]');
        if (!w) return;
        e.preventDefault();
        const id = w.dataset.k ?? w.dataset.ek;
        const [g0, c0, v0] = id.split(' ')[0].split(':');
        // Both languages, whichever is on screen: the Greek words, and the English the reader shows for them.
        let word = w.querySelector('.pi-g')?.textContent ?? w.textContent, en = null;
        const vs = w.dataset.k && text?.[g0]?.find((x) => String(chapterOf(x)) === c0 && String(x.v) === v0);
        if (vs) {
          const is = id.split(' ').map((k) => +k.split(':')[3]);
          word = is.map((i) => vs.w?.[i]?.[0]).filter(Boolean).join(' ') || word;
          const ch = (vs.ch ?? []).filter((c) => is.includes(c.m) || c.g?.some((i) => is.includes(i)));
          en = ch.map((c) => c.t).join(' … ') || null;
        } else if (w.dataset.ek) en = w.textContent;
        editor.pick({ id, label: `${GOSPELS[g0]?.name ?? g0} ${Number(c0) % 1000}:${v0}`, word, en, pns: headingIds(w) });
        return;
      }
      // Off, three quick Cmd-clicks on words open it.
      if (!edit && (e.metaKey || e.ctrlKey) && e.target.closest?.('[data-k]') && knock()) { e.preventDefault(); pinned.current = null; clear(); return; }
      // A section heading in any book: that passage becomes the current one, and every book scrolls to it.
      const ph = e.target.closest?.('.sc-ph[data-ph]');
      if (ph) {
        const ids = ph.dataset.ph.split(' ');
        const n = ids.includes(passageId) ? passageId : ids[0];
        pinned.current = null; clear();
        if (n === passageId) bringUp(n, false);
        else { setMissing({}); replaceRoute({ tool: 'parallels', passage: n, writer }); }
        return;
      }
      const el = target(e);
      if (el && (el !== pinned.current || !el.classList.contains('pinned')) && /\bpm\b/.test(el.className)) {
        pinned.current = el; pinnedAt.current = Date.now(); light(el); el.classList.add('pinned'); steering.current = Date.now();
        // A word clicked low in its book (the bottom 35%) glides up to the middle first, and the others meet it there.
        const col = el.closest('.par-col');
        const box = col?.getBoundingClientRect(), r = el.getBoundingClientRect();
        let y0 = r.top;
        if (box && r.top > box.top + box.height * 0.65) {
          const mid = box.top + box.height / 2 - r.height / 2;
          col.scrollBy({ top: r.top - mid, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
          y0 = mid;
        }
        alignTo(deskRef.current, el, y0);
        // If anything moved the word you clicked while the others glided (a scroll still coasting, a passage
        // change), put it back where you clicked it and line the others up with it again.
        setTimeout(() => {
          if (pinned.current !== el || !el.isConnected) return;
          const d = el.getBoundingClientRect().top - y0;
          if (Math.abs(d) > 4) { steering.current = Date.now(); el.closest('.par-col')?.scrollBy({ top: d }); alignTo(deskRef.current, el); }
        }, 900);
        // A word in another passage makes that passage the current one (the scrolls stay where they are).
        const n = passageAt(el, passageId);
        if (n && n !== passageId) { fromScroll.current = n; setMissing({}); replaceRoute({ tool: 'parallels', passage: n, writer }); }
      } else { pinned.current = null; clear(); }
      onPin?.();
    },
  };

  if (books.error) return <p className="failure">Couldn’t load the Gospels. Check your connection and reload.</p>;
  if (!text) return <Loader label="Loading the Gospels" />;

  return (
    <div className="desk scrolls" ref={deskRef} {...events}>
      {/* A book without this passage narrows slightly (10%), giving a little room to the books that have it. */}
      <div className="par-cols" style={{ '--gt': heads.map((x) => (x.kind === 'page' ? 'minmax(0, var(--fp))' : x.kind === 'book' ? (missing[x.g] && x.g !== writer ? 'minmax(0, var(--fa))' : 'minmax(0, var(--fb))') : 'var(--fs)')).join(' ') }}>
        {heads.map((h) => {
          if (h.kind === 'later') return h.spine;
          const g = h.g;
          const isWriter = g === writer;
          return (
            <section key={g} className={`par-col ${isWriter ? 'page' : 'book'}${h.off ? ' off' : ''}${!isWriter && missing[g] ? ' absent' : ''}`} data-g={g} tabIndex={0} aria-label={GOSPELS[g].name}>
              <header className="par-col-head">
                {h.head}
                {missing[g] && <p className="sc-miss" title={`${GOSPELS[g].name} doesn’t tell this passage`}>Not here</p>}
                {h.jump}
              </header>
              <Book edit={edit} verses={text[g]} g={g} isWriter={isWriter} starts={starts[g]} match={isWriter ? mw : ms[g]} under={isWriter ? null : mu[g]} script={script} ilin={ilin} multi={dir !== 'parallels'} />
            </section>
          );
        })}
      </div>
      <Tooltip state={tip.state} />
    </div>
  );
}

// Several passages can start at one verse. Their titles are joined, but parts of one story say its name once:
// "A House Divided" and "A House Divided (part 3)" read just "A House Divided" (and "The Lord's Prayer" twice, once).
const baseTitle = (t) => t.replace(/\s*\(part \d+\)$/i, '').replace(/'/g, '’'); // straight and curly apostrophes alike
function headingOf(ps) {
  const out = [];
  for (const p of ps) {
    const base = baseTitle(p.title);
    const i = out.findIndex((t) => baseTitle(t) === base);
    if (i < 0) out.push(p.title);
    else out[i] = base;
  }
  return out.join(' · ');
}

// A phrase's words the translator supplied, from the BSB's brackets in its glosses ("[the soldiers] led Him away"):
// [supplied words before, the rest, supplied words after]. Supplied words in the middle of a phrase stay in it.
const ARTICLE = new Set(['ὁ', 'ἡ', 'τό', 'τὸ', 'τοῦ', 'τῆς', 'τῷ', 'τῇ', 'τόν', 'τὸν', 'τήν', 'τὴν', 'οἱ', 'αἱ', 'τά', 'τὰ', 'τῶν', 'τοῖς', 'ταῖς', 'τούς', 'τοὺς', 'τάς', 'τὰς'].map((x) => x.normalize('NFC')));
function supplied(t, glosses, article = false) {
  let lead = '', body = t, tail = '';
  for (const gl of glosses) {
    for (const m of (gl ?? '').matchAll(/\[([^\]]+)\]/g)) {
      const w = m[1].trim(), low = body.toLowerCase(), wl = w.toLowerCase();
      if (article && wl === 'the') continue;
      if (!lead && low.startsWith(`${wl} `)) { lead = body.slice(0, w.length); body = body.slice(w.length + 1); }
      else if (!tail && low.endsWith(` ${wl}`)) { tail = body.slice(body.length - w.length); body = body.slice(0, body.length - w.length - 1); }
    }
  }
  return [lead, body, tail];
}

// The passage a word belongs to: the last passage heading before it in its own book. A heading shared by several
// passages names the one already current if it's among them, else the first.
// Every passage the heading above a word names (one heading can start several).
function headingIds(el) {
  const col = el.closest('.par-col');
  let cur = null;
  for (const h of col?.querySelectorAll('[data-ph]') ?? []) {
    if (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) cur = h; else break;
  }
  return cur?.dataset.ph.split(' ') ?? [];
}

function passageAt(el, current) {
  const col = el.closest('.par-col');
  if (!col) return null;
  let cur = null;
  for (const h of col.querySelectorAll('[data-ph]')) {
    if (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) cur = h; else break;
  }
  const ids = cur?.dataset.ph.split(' ') ?? [];
  return ids.includes(current) ? current : ids[0] ?? null;
}

// Slide every other scroll so the first partner of the clicked word sits level with it.
function alignTo(desk, el, at) {
  if (!desk || !el) return;
  const y = at ?? el.getBoundingClientRect().top; // where the clicked word is, or is gliding to
  // Every column is measured first and scrolled after: a scroll between two measurements would make the browser lay
  // out the whole desk again for the next one.
  const moves = [];
  for (const col of desk.querySelectorAll('.par-col')) {
    if (col.contains(el)) continue;
    const hits = [...col.querySelectorAll('.lit')];
    if (!hits.length) continue;
    // The partner nearest to where the column already is, so a word repeated far away doesn't drag it there.
    let h = null;
    for (const x of hits) { const r = x.getBoundingClientRect(); if (!h || Math.abs(r.top - y) < Math.abs(h.top - y)) h = r; }
    // Level with the word you chose, but always wholly in view, under the column's heading; and a partner coming
    // up from below stops no lower than 60% of the way down, where the eye can find it.
    const box = col.getBoundingClientRect();
    const head = col.querySelector('.par-col-head')?.offsetHeight ?? 0;
    let want = Math.max(y, box.top + head + 12);
    want = Math.min(want, box.bottom - h.height - 12);
    if (h.top > box.bottom - h.height) want = Math.min(want, box.top + box.height * 0.6);
    const d = h.top - want;
    if (Math.abs(d) > 2) moves.push({ col, d, near: col.clientHeight * 0.6 });
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const { col, d, near } of moves) {
    // A partner pages away isn't scrolled to through all the text between: jump to just short of it, then glide the rest.
    if (!still && Math.abs(d) > near * 2) { col.scrollBy({ top: d - Math.sign(d) * near, behavior: 'auto' }); col.scrollBy({ top: Math.sign(d) * near, behavior: 'smooth' }); }
    else col.scrollBy({ top: d, behavior: still ? 'auto' : 'smooth' });
  }
}

// One whole Gospel: passage headings where parallels begin, then every verse, its words marked by what matched.
const Book = memo(function Book({ edit, verses, g, isWriter, starts, match, under, script, ilin, multi }) {
  const greek = script !== 'en';
  const hebrew = script === 'he';
  const color = (m) => (isWriter ? GOSPELS[m.from?.[0]]?.color : GOSPELS[g].color);
  const both = (m) => isWriter && m?.from?.length > 1;
  // In English, a word the BSB renders the same on both sides reads as the same word, whatever its Greek form.
  const eff = (x) => (!greek && x.en ? 'v' : x.cls);
  // One source word for word, the other in another form: a split pen, the full pen and the light pen, earlier on top.
  const mix = (m) => { if (!isWriter || both(m) || !m?.mix) return null; const [t, b] = m.mix; const et = eff(t), eb = eff(b); return et !== eb && /^[ve]$/.test(et) && /^[ve]$/.test(eb) ? [t, et, b, eb] : null; };
  const look = (m) => { if (!m) return undefined; const x = mix(m); if (x) return { '--c': GOSPELS[x[0].s].color, '--c2': GOSPELS[x[2].s].color }; return both(m) ? { '--c': color(m), '--c2': GOSPELS[m.from[1]].color, '--cw': GOSPELS[g].color } : { '--c': color(m) }; };
  const cls = (m) => { if (!m) return undefined; const x = mix(m); return x ? `pm pm-mix pm-t${x[1]} pm-b${x[3]}` : `pm pm-${eff(m)}${both(m) ? ' pm-both' : ''}`; };
  const get = (k) => { const m = match?.get(k); return typeof m === 'string' ? { cls: m } : m ?? null; };
  const best = (ks) => ks.map(get).filter(Boolean).sort((a, b) => RANK[b.cls] - RANK[a.cls])[0] ?? null;
  // What this source itself took from an earlier source: an underline in that source's color.
  const up = (ks) => { for (const k of ks) { const f = under?.get(k); if (f) return f; } return null; };
  // Words this source itself took: a faint thread under them. (No edge marks where a run begins: the highlight and
  // the thread already show it, and the marks drew stray lines at the seams.)
  const cn = (m, u) => [cls(m), u && 'pm-u'].filter(Boolean).join(' ') || undefined;
  const sty = (m, u) => (u ? { ...look(m), '--u': GOSPELS[u[0]].color } : look(m));
  // Consecutive words in the same pen read as one stroke: the space between them is colored too (pm-gap), and the
  // corners where they meet are squared off. Each word stays its own span, so it still lights up and opens on its own.
  // Only a plain space joins; punctuation between two words breaks the stroke. Not in the interlinear, where each
  // word is its own box.
  const pen = (m) => { if (mix(m)) return null; const t = /\bpm-([ve])\b/.exec(cls(m) ?? '')?.[1]; return t ? `${t}|${color(m)}|${both(m) ? GOSPELS[m.from[1]].color : ''}` : null; }; // the full pen (v) or the light pen (e)
  const joined = (items) => {
    const out = [];
    // A run of words in one pen is wrapped in one span that carries the color, so it paints as one shape with no
    // hairline seams where the words meet. The words inside keep their own spans (each still lights up and opens).
    let run = null;
    const flush = (jr) => {
      if (!run) return;
      out.push(<span key={`r${run.k}`} className={`${run.cls}${run.jl ? ' pm-run-jl' : ''}${jr ? ' pm-run-jr' : ''}`} style={run.style}>{run.kids}</span>);
      run = null;
    };
    items.forEach((it, i) => {
      if (it.ek) { flush(); out.push(it.lead, <span key={i} data-ek={it.ek}>{it.body}</span>, it.after); return; } // the editor: an English-only word, selectable
      if (it.text != null) { flush(); out.push(it.text); return; }
      const prev = items[i - 1];
      const next = items[i + 1];
      const p = pen(it.m);
      // Two highlighted words in different pens (a full one beside a light one, or two colors) also run together:
      // corners squared, the space between split half and half.
      const touch = (o, sep) => !ilin && p && o && o.text == null && sep === ' ' && !!pen(o.m);
      const joinL = touch(prev, it.sep) && !prev.after;
      const joinR = touch(next, next?.sep) && !it.after;
      const sameL = joinL && pen(prev.m) === p;
      const sameR = joinR && pen(next.m) === p;
      if (sameL) run.kids.push(' ');
      else {
        flush(joinL);
        out.push(!joinL ? it.sep
          : <span key={`g${i}`} className={`pm-gap pm-gap-split gl-${pen(prev.m)[0]} gr-${p[0]}`} style={{ '--cl': color(prev.m), '--cr': color(it.m) }} aria-hidden="true"> </span>);
        if (sameR) run = { k: i, jl: joinL, kids: [], style: look(it.m), cls: `pm-run${p[0] === 'e' ? ' pm-run-e' : ''}${both(it.m) ? ' pm-both' : ''}` };
      }
      const c = [cn(it.m, it.u), joinL && 'pm-jl', joinR && 'pm-jr'].filter(Boolean).join(' ') || undefined;
      (run ? run.kids : out).push(<span key={i} className={c} style={sty(it.m, it.u)} data-k={it.ks.join(' ')}>{it.body}</span>);
      if (!sameR) flush(joinR);
      if (it.after) out.push(it.after);
    });
    flush();
    return out;
  };
  return (
    <div className={`par-text${greek ? ' greek' : ''}${hebrew ? ' hebrew' : ''}${greek && ilin ? ' par-ilin' : ''}`} lang={hebrew ? 'he' : greek ? 'grc' : 'en'} dir={hebrew ? 'rtl' : undefined}>
      {blocksOf(verses, starts, multi).map((blk) => (
        // One passage per block, which the browser skips laying out while it's off screen (.par-blk in index.css).
        <div key={blk.key} className="par-blk">
          {blk.verses.map(([v, vi]) => {
        const ps = starts.get(`${v.c}:${v.v}`);
        // A new book within Samuel–Kings or Chronicles gets its name.
        const newBook = multi && (vi === 0 || Math.floor(verses[vi - 1].c / 1000) !== Math.floor(v.c / 1000));
        return (
          <span key={`${v.c}:${v.v}`}>
            {newBook && <span className="sc-book" role="heading" aria-level={3}>{OT_NAMES[Math.floor(v.c / 1000)]}</span>}
            {ps && (
              <span className="sc-ph" data-ph={ps.map((p) => p.n).join(' ')} role="heading" aria-level={3}>
                {headingOf(ps)}
              </span>
            )}
            <span className="vn">{v.c % 1000}:{v.v}</span>
            {joined(greek
              ? v.w.map((w, i) => {
                const k = gk(g, v.c, v.v, i);
                const m = get(k);
                return { sep: i > 0 && !v.w[i - 1][0].endsWith('־') ? ' ' : null, ks: [k], m, u: up([k]), body: ilin ? <><span className="pi-g">{w[0]}</span><span className="pi-e" lang="en">{gloss(w[1])}</span></> : w[0] };
              })
              : v.ch.map((c, ci) => {
                if (c.m == null) return edit ? { text: true, lead: `${ci > 0 ? ' ' : ''}${c.pre ?? ''}`, ek: `${g}:${v.c}:${v.v}:e${ci}`, body: c.t, after: c.p ?? null } : { text: `${ci > 0 ? ' ' : ''}${c.pre ?? ''}${c.t}${c.p ?? ''}` };
                const ks = [...new Set([c.m, ...(c.g ?? [])])].sort((a, b) => a - b).map((i) => gk(g, v.c, v.v, i));
                // Words the translator supplied (the BSB brackets them: "[the soldiers] led Him away") aren't in the
                // Greek, so they stay out of the highlight, in italics, as the King James set its added words.
                // (A "the" the BSB brackets is in the Greek after all when an article stands just before: τοῦ προφήτου.)
                const art = ARTICLE.has(v.w?.[c.m - 1]?.[0]?.normalize('NFC'));
                const [lead, body, tail] = supplied(c.t, [c.m, ...(c.g ?? [])].map((i) => v.w?.[i]?.[1]), art);
                const sep = `${ci > 0 ? ' ' : ''}${c.pre ?? ''}`;
                return {
                  sep: lead ? [sep, <i key="s" className="pm-sup">{lead}</i>, ' '] : sep || null,
                  ks, m: best(ks), u: up(ks), body,
                  after: tail ? [' ', <i key="t" className="pm-sup">{tail}</i>, c.p ?? null] : c.p ?? null,
                };
              }))}{' '}
          </span>
        );
          })}
        </div>
      ))}
    </div>
  );
});

// A book's verses cut into blocks where a passage heading or a new book's name begins (both stand on their own
// lines already, so the cut doesn't change how the text flows). Each verse keeps its index in the whole book.
function blocksOf(verses, starts, multi) {
  const out = [];
  let cur = null;
  verses.forEach((v, vi) => {
    const cut = starts.has(`${v.c}:${v.v}`) || (multi && vi > 0 && Math.floor(verses[vi - 1].c / 1000) !== Math.floor(v.c / 1000));
    if (!cur || cut) { cur = { key: `${v.c}:${v.v}`, verses: [] }; out.push(cur); }
    cur.verses.push([v, vi]);
  });
  return out;
}
