import { raiseKeyboard } from '../lib/keyboard.js';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { AVAILABLE, BOOKS, bookBySlug, isOT } from '../data/books.js';
import { NT_SHELVES, OT_CHAPTERS, OT_SHELVES, otSlug } from '../data/shelves.js';
import { bookDate } from '../data/scholarship.js';
import { parseReference } from '../lib/reference.js';
import { SHOWN as SHELVES, SHELVES as ALL_SHELVES, READY, LIBRARY as ALL_LIB } from '../data/library.js';
import { NH_CODICES } from '../data/nagHammadi.js';
import { subscribeNowPlaying, getNowPlaying } from '../lib/voice.js';
import { Wave } from '../lib/playerShape.jsx';

// The Nag Hammadi texts that sit on no listed shelf get one of their own in the picker ("More from Nag Hammadi").
const FOUND_SHELVES = [...SHELVES, ...ALL_SHELVES.filter((s) => s.id === 'nhlib')];
import { useMedia } from '../hooks/useMedia.js';
import Logo from './Logo.jsx';
import { PHONE } from '../lib/phone.js';

// Every book in Bible order, under the traditional section names.
const ORDER_OT = OT_SHELVES.map((s) => ({ ...s, label: { Law: 'The Law', Prophets: 'Major prophets', 'The Twelve': 'Minor prophets' }[s.label] ?? s.label }));
const NT_SLUGS = BOOKS.map((b) => b.slug);
const between = (a, b) => NT_SLUGS.slice(NT_SLUGS.indexOf(a), NT_SLUGS.indexOf(b) + 1);
const ORDER_NT = [
  { label: 'The Gospels', kind: 'gospel', books: between('matthew', 'john') },
  { label: 'History', kind: 'gospel', books: ['acts'] },
  { label: 'Pauline letters', kind: 'paul', books: between('romans', 'philemon') },
  { label: 'General letters', kind: 'other', books: between('hebrews', 'jude') },
  { label: 'Prophecy', kind: 'other', books: ['revelation'] },
];

// One button ("1 Samuel 17") that opens the Bible's table of contents: every book in order, under its section,
// with its number of chapters where a printed contents page has page numbers. Books not in the app yet are dimmed.
// Desktop: the contents in columns; a chosen book's chapters sit in a strip at the bottom (so nothing reflows).
// Phones: one list (scrolled to where you are); tapping a book swaps the list for its chapters, with a way back.
// A search box at the top filters the list as you type, and a reference ("John 3:16") goes straight there.
export default function BookPicker({ book, chapter, go, compact = false, search = true, lib = null }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');
  const viaSearch = useRef(false);
  const [hov, setHov] = useState(null); // desktop: the book under the pointer, previewed in the footer
  const [pick, setPick] = useState(null);
  // Phones' drawer: the book whose chapters are open, Psalms' group of fifty, and the part of the list in view.
  const [exp, setExp] = useState(null);
  const [psGroup, setPsGroup] = useState(null);
  const drag = useRef({ x: 0, y: 0, dx: 0, on: null });
  const [part, setPart] = useState('nt');
  const [fly, setFly] = useState(null); // mouse: where the picked book's chapters pop out, beside it // the book whose chapters show (defaults to the current one)
  const phone = useMedia(PHONE);
  const box = useRef(null);
  const popRef = useRef(null); // the panel; on phones it's portaled to the page, outside `box`
  const [testament, setTestament] = useState(isOT(book) ? 'ot' : 'nt');
  // The Bible's table of contents, or Other writings: books outside the canon, on their own shelves. It opens on
  // the one you're reading from.
  const [view, setViewRaw] = useState(lib ? 'other' : 'bible');
  const setView = (v) => {
    setViewRaw(v); setFly(null); setPick(null);
    // Desktop: switching between the Bible and Other writings hands the cursor back to the search box.
    if (!phone) requestAnimationFrame(() => popRef.current?.querySelector('.bp-q input')?.focus({ preventScroll: true }));
  };


  // The pinned chapter header's chevron (phones, once this bar has scrolled away) opens the picker straight away.
  // Only the first picker on the page answers it.
  useEffect(() => {
    const first = () => document.querySelector('.bp') === box.current;
    const ask = () => { if (first()) { viaSearch.current = false; setOpen(true); } };
    // Phones: the chapter title's search button, the same as this bar's magnifier.
    const find = () => { if (first()) { viaSearch.current = true; setOpen(true); } };
    addEventListener('attested:books', ask);
    addEventListener('attested:search', find);
    return () => { removeEventListener('attested:books', ask); removeEventListener('attested:search', find); };
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    setViewRaw(lib ? 'other' : 'bible');
    setPick(null);
    setFly(null);
    setHov(null);
    setTestament(isOT(book) ? 'ot' : 'nt');
    setQ('');
    setMsg('');
    const away = (e) => { if (!box.current?.contains(e.target) && !popRef.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('.bp-btn')?.focus(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    // The search box always takes focus, so you can type a book or verse straight away.
    requestAnimationFrame(() => {
      // Phones: only the magnifier raises the keyboard; the book button just shows the list.
      // Desktop always, and anywhere the magnifier opened it: the search box takes focus, and keeps it if anything
      // else grabbed it while the picker was drawing.
      if (!phone || viaSearch.current) {
        const take = () => { const i = popRef.current?.querySelector('.bp-q input, .pb-search input'); if (i && document.activeElement !== i) i.focus({ preventScroll: true }); };
        take(); setTimeout(take, 120);
      }
      // Phones: the sheet's list opens at the book you're reading.
      const list = popRef.current?.querySelector('.pb-list');
      const mine = list?.querySelector('.pb-row.here');
      if (list && mine) list.scrollTop = mine.offsetTop - list.clientHeight / 3;
      // Phones: start the list at the book you're reading.
      const here = popRef.current?.querySelector('.bp-b[aria-current="true"]');
      const pop = popRef.current;
      // Never past the right edge of the window: the panel opens at the button, so it gets the room to its right.
      if (pop) pop.style.setProperty('--bpx', `${Math.max(0, pop.getBoundingClientRect().left)}px`);
      // (Computers open at the top of the Bible, or of the Apocryphal books when reading one: see jumpTo below.)
      if (phone && here && pop && pop.scrollHeight > pop.clientHeight) pop.scrollTop = here.offsetTop - pop.clientHeight / 3;
      else if (pop && !lib) pop.scrollTop = 0;
    });
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open, book, phone, lib]);

  // On computers a book's chapters open right beside it, at its height, so the pointer barely moves; with the
  // keyboard (Enter), chapter 1 gets the focus there.
  // A book with no chapters to choose opens straight away. On computers its name first flashes the same settling
  // border as the chapter popout; then the book opens and the panel closes together (opening it first would reshuffle
  // the panel under the flash).
  const openNow = (to, e) => {
    const row = e?.currentTarget;
    if (phone || !row) { go(to); setOpen(false); return; }
    row.classList.add('bp-picked');
    setTimeout(() => { go(to); setOpen(false); }, 380);
  };
  const choose = (b, e) => {
    if (b?.lib) {
      // Other writings: a book of chapters opens its chapters like a Bible book; a book of sayings opens at the top.
      if (!b.ready) return;
      if (b.unit === 'sayings' || !(b.chapters > 1)) { openNow({ tool: 'library', lib: b.slug, chapter: 1 }, e); return; }
    } else if (!b || !AVAILABLE.has(b.slug)) return;
    if ((b.only ?? []).length === 1 || b.chapters === 1) { openNow({ tool: 'text', book: b, chapter: b.only?.[0] ?? 1 }, e); return; }
    setPick(b);
    const pop = popRef.current;
    // Computers: the chapters pop out beside the book, by mouse or keyboard; with the keyboard, chapter 1 has the
    // focus, so Enter opens it.
    if (!phone && pop && e?.currentTarget) {
      const pr = pop.getBoundingClientRect();
      const r = e.currentTarget.getBoundingClientRect();
      const W = 268;
      const rows = Math.ceil(Math.min(b.chapters > 100 ? 50 : b.chapters, b.chapters) / 6);
      const h = 44 + rows * 40 + (b.chapters > 100 ? 44 : 0);
      const room = r.right + 8 + W <= pr.right - 8;
      const left = room ? r.right - pr.left + 8 : r.left - pr.left - 8 - W;
      const top = Math.max(8, Math.min(r.top - pr.top + pop.scrollTop - 8, pop.scrollHeight - h - 8));
      setFly({ top, left: Math.max(8, left) });
      if (!e.detail) requestAnimationFrame(() => popRef.current?.querySelector('.bp-fly .bp-nums button')?.focus());
      return;
    }
    setFly(null);
    requestAnimationFrame(() => popRef.current?.querySelector('.bp-nums button')?.focus());
  };
  const toChapter = (c) => { go(gridBook.lib ? { tool: 'library', lib: gridBook.slug, chapter: c } : { tool: 'text', book: gridBook, chapter: c }); setOpen(false); };

  const bookBtn = (b, label) => {
    const here = !lib && b && b.slug === book.slug; // reading an Apocryphal book: no Bible book is current
    const on = b && gridBook && !gridBook.lib && b.slug === gridBook.slug;
    const avail = b && AVAILABLE.has(b.slug);
    const count = b?.only && b.only.length < b.chapters ? `${b.only.length}/${b.chapters}` : (b?.chapters ?? OT_CHAPTERS[label]);
    return (
      <button key={label} type="button" className={`bp-b${on ? ' on' : ''}${avail ? '' : ' off'}`} aria-current={here ? 'true' : undefined}
        aria-disabled={avail ? undefined : 'true'} onClick={(e) => choose(b, e)} onMouseEnter={phone ? undefined : () => setHov({ b, name: label })} onFocus={phone ? undefined : () => setHov({ b, name: label })}
        aria-label={`${label}${avail ? '' : ', coming soon'}`}>
        <span className="bp-name">{label}</span>
        <span className="bp-lead" aria-hidden="true" />
        <span className="bp-n" aria-hidden="true">{count}</span>
      </button>
    );
  };

  // Other writings, as the picker's books: `lib` marks them; only `ready` ones open.
  const asBook = (x) => ({ slug: x.slug, name: x.name, chapters: x.unit === 'sayings' ? 1 : x.n, lib: true, ready: !!x.ready, unit: x.unit, date: x.date, count: x.n, nh: x.nh });
  const libBtn = (x) => {
    const b = asBook(x);
    const here = lib?.slug === b.slug;
    const on = gridBook?.lib && gridBook.slug === b.slug;
    // From the Nag Hammadi jar: an NH tag at the right.
    return (
      <button key={b.slug} type="button" className={`bp-b lb-b${on ? ' on' : ''}${b.ready ? '' : ' off'}`} aria-current={here ? 'true' : undefined}
        aria-disabled={b.ready ? undefined : 'true'} onClick={(e) => choose(b, e)} onMouseEnter={phone ? undefined : () => setHov({ b, name: b.name })} onFocus={phone ? undefined : () => setHov({ b, name: b.name })}
        aria-label={`${b.name}${b.nh ? ', from Nag Hammadi' : ''}${b.ready ? '' : ', coming soon'}`}>
        <span className="bp-name" title={b.name}>{b.name}</span>
        <span className="bp-lead" aria-hidden="true" />
        <span className="bp-n" aria-hidden="true">{b.count > 1 ? b.count : ''}</span>
        {/* Its own column at the far right, the same width on every row of a shelf that has any, so the tags line up. */}
        <span className={`lb-tag${b.nh ? ' lb-nh' : ''}`} aria-hidden="true" title={b.nh ? 'From the Nag Hammadi library' : undefined}>{b.nh ? 'NH' : ''}</span>
      </button>
    );
  };


  // Typing a name filters the shelves (by name or a short form like "1 cor"); with a number it's a reference.
  const query = q.trim().toLowerCase();
  const isRef = /[a-z]\s*\d/i.test(query);
  const norm = (t) => t.toLowerCase().replace(/\s+/g, '');
  const matchesQ = (name, b, t) => norm(name).startsWith(norm(t)) || name.toLowerCase().split(' ').some((w) => w.startsWith(t.toLowerCase()))
    || (b?.aliases ?? []).some((a) => norm(a).startsWith(norm(t)));
  const matches = (name, b) => !query || matchesQ(name, b, isRef ? nameQ : query);
  // Narrowed to one book? Show its chapters. A number after the name ("mark 3", "1 cor 13:4") picks the chapter.
  const parts = query.match(/^(.*[a-z.])\s*(\d+)?/i);
  const nameQ = isRef ? (parts?.[1] ?? '').trim() : query;
  const chQ = isRef && parts?.[2] ? Number(parts[2]) : null;
  const ALL = [...OT_SHELVES.flatMap((x) => x.books.map((n) => [bookBySlug(otSlug(n)), n])), ...NT_SHELVES.flatMap((x) => x.books.map((n) => [bookBySlug(n), bookBySlug(n).name]))];
  const hits = nameQ ? ALL.filter(([b, n]) => b && AVAILABLE.has(b.slug) && matchesQ(n, b, nameQ)) : [];
  const exact = hits.find(([b, n]) => norm(n) === norm(nameQ) || (b.aliases ?? []).some((a) => norm(a) === norm(nameQ)));
  const single = exact?.[0] ?? (hits.length === 1 ? hits[0][0] : null);
  const gridBook = pick ?? (query ? single : lib ? asBook(lib) : book); // the book you're reading, Bible or not
  const gridChapters = gridBook ? (gridBook.only ?? Array.from({ length: gridBook.chapters }, (_, i) => i + 1)) : [];
  const chHit = chQ != null && gridBook && gridBook === single && gridChapters.includes(chQ) ? chQ : null;
  // A very long book (Psalms) opens its chapters in groups of 50, one group at a time: the group with the
  // chapter you're on (or the one you typed), until you choose another.
  const groups = gridChapters.length > 100 ? Array.from({ length: Math.ceil(gridChapters.length / 50) }, (_, i) => gridChapters.slice(i * 50, i * 50 + 50)) : null;
  const groupOf = (c) => (groups ? Math.max(0, groups.findIndex((g) => g.includes(c))) : 0);
  const [gPick, setGPick] = useState(null);
  const [topG, setTopG] = useState(null); // the top row's group of fifty (Psalms), once you choose one // { slug, i }: a group you chose
  const gi = !groups ? 0 : chHit != null ? groupOf(chHit) : gPick?.slug === gridBook?.slug ? gPick.i : gridBook?.slug === book.slug ? groupOf(chapter) : 0;
  const shown = groups ? groups[gi] : gridChapters;
  const groupBar = groups && (
    <div className="seg seg-sub bp-cgroups" role="group" aria-label={`Chapters of ${gridBook.name}, in groups`}>
      {groups.map((g, i) => (
        <button key={g[0]} type="button" aria-pressed={i === gi} onClick={() => setGPick({ slug: gridBook.slug, i })}>{g[0]}–{g[g.length - 1]}</button>
      ))}
    </div>
  );
  const shelves = (list, ot) => list.map((s) => {
    const items = s.books.map((x) => {
      const b = ot ? bookBySlug(otSlug(x)) : bookBySlug(x);
      return { b, name: ot ? x : b.name };
    }).filter(({ b, name }) => matches(name, b));
    if (!items.length) return null;
    return (
      <section key={s.label} className="bp-shelf">
        <h4>{s.label}</h4>
        <div className="bp-books">{items.map(({ b, name }) => bookBtn(b, name))}</div>
      </section>
    );
  });
  const otS = shelves(ORDER_OT, true);
  const ntS = shelves(ORDER_NT, false);
  // Other writings, on shelves around each testament. The Buried and found shelf ends with a way to the whole
  // Nag Hammadi library.
  // Every Nag Hammadi text we have is right here (tagged NH): its gospels on the gospels shelf, the rest on a shelf of
  // their own after it. A shelf's small headings (which Bibles have these books) show when not searching.
  const libShelves = (side) => FOUND_SHELVES.filter((s) => s.side === side).map((s) => {
    const items = s.books.filter((x) => matches(x.name, null));
    if (!items.length) return null;
    const name = s.id === 'nhlib' ? 'More from Nag Hammadi' : s.name;
    return (
      <section key={s.id} className={`bp-shelf lb-${s.id}`}>
        <h4 title={s.note || undefined}>{name}{s.term && <small>{s.term}</small>}</h4>
        <div className="bp-books">{query || !items.some((x) => x.head) ? items.map(libBtn)
          // Each small heading kept with its books, so a column never ends on a heading alone.
          : items.reduce((gs, x) => { if (x.head || !gs.length) gs.push({ head: x.head, books: [] }); gs[gs.length - 1].books.push(x); return gs; }, [])
            .map((g) => <div key={g.books[0].slug} className="lb-grp">{g.head && <h5 className="lb-head">{g.head}</h5>}{g.books.map(libBtn)}</div>)}</div>
      </section>
    );
  });
  // Computers, not searching: each table in explicit columns that all start level. A column that begins partway
  // through a shelf keeps an empty header space, so every column's first book sits on the same line.
  const deskCols = (sections, n) => {
    const HEAD = 1.5; // a header weighs about one and a half rows
    const total = sections.reduce((t, x) => t + HEAD + x.rows.length, 0);
    const cols = [[]];
    let w = 0;
    sections.forEach((x) => {
      [{ head: x }, ...x.rows.map((row) => ({ row }))].forEach((e) => {
        const ew = e.head ? HEAD : 1;
        const room = (total / n) * cols.length + 0.5;
        // A new column once this one is full; a header never sits alone at the foot of a column.
        if (cols.length < n && cols[cols.length - 1].length && (w + ew > room || (e.head && w + ew + 1 > room))) cols.push([]);
        cols[cols.length - 1].push(e);
        w += ew;
      });
    });
    return cols;
  };
  const deskTable = (cols, cls) => (
    <div className={`bp-grid ${cls}`} style={{ '--n': cols.length }}>
      {cols.map((c, i) => (
        <div key={i} className="bp-gcol">
          {!c[0]?.head && <div className="bp-hd bp-hd-empty" aria-hidden="true" />}
          {c.map((e) => (e.head
            ? <div key={`h-${e.head.key}`} className="bp-hd"><h4>{e.head.title}{e.head.chapters && <span className="bp-hd-ch">chapters</span>}</h4>{e.head.sub != null && <p>{e.head.sub}</p>}</div>
            : e.row))}
        </div>
      ))}
    </div>
  );
  const bibleCols = (list, ot, n) => deskCols(list.map((x, i) => ({ key: x.label, title: x.label, chapters: i === 0,
    rows: x.books.map((y) => { const b = ot ? bookBySlug(otSlug(y)) : bookBySlug(y); return bookBtn(b, ot ? y : b.name); }) })), n);
  // The Apocryphal tables: a column per shelf (the first shelf's Bibles split in two), each header a title and one
  // line under it: which Bibles have them, or what scholars call them.
  const libCols = (side) => FOUND_SHELVES.filter((x) => x.side === side).flatMap((x) => {
    // The Nag Hammadi shelf's header carries the NH tag itself: the key for the tags on the books.
    const title = x.id === 'nhlib' ? <>More from Nag Hammadi <span className="lb-nh bp-hd-nh" title="Found in the Nag Hammadi library">NH</span></> : x.name;
    const sub = x.id === 'nhlib' ? 'Buried in the 300s, found in Egypt in 1945' : x.term || '';
    if (!x.books.some((y) => y.head)) return [{ key: x.id, title, sub, rows: x.books.map(libBtn) }];
    const groups = x.books.reduce((gs, y) => { if (y.head || !gs.length) gs.push({ head: y.head, books: [] }); gs[gs.length - 1].books.push(y); return gs; }, []);
    const [first, ...rest] = groups;
    return [
      { key: `${x.id}-0`, title, sub: first.head, rows: first.books.map(libBtn) },
      { key: `${x.id}-1`, title: '', sub: rest[0].head,
        rows: rest.flatMap((g, i) => [...(i ? [<h5 key={`hh-${g.head}`} className="lb-head">{g.head}</h5>] : []), ...g.books.map(libBtn)]) },
    ];
  }).map((x) => [{ head: x }, ...x.rows.map((row) => ({ row }))]);
  const libOt = libShelves('ot');
  const libNt = libShelves('nt');
  const libHits = query ? [...libOt, ...libNt].some(Boolean) : false;
  // A reference to a book of Other writings ("didache 4", "thomas 77"): only when no Bible book has the name.
  const libRef = (() => {
    // A book whose whole name has a number in it ("Psalm 151", "1 Enoch", "3 Corinthians") is that book, not a
    // chapter of a Bible book.
    // "psalms 151", "ps 151" and "Ps. 151" mean it too: the same number after the start of the name.
    const parts = (t) => { const m = norm(t).replace(/\./g, '').match(/^(\d*)([a-z]+)(\d+)$/); return m && { pre: m[1], word: m[2], num: m[3] }; };
    const qp = query && parts(query);
    const whole = query && READY.find((r) => {
      if (norm(r.name) === norm(query)) return true;
      const np = /\d/.test(r.name) && parts(r.name);
      return !!(np && qp && np.num === qp.num && np.pre === qp.pre && [qp.word, qp.word.replace(/s$/, '')].some((w) => w.length >= 2 && np.word.startsWith(w)));
    });
    if (whole) return { tool: 'library', lib: whole.slug, chapter: 1, label: whole.name };
    if (!isRef || hits.length) return null;
    if (chQ == null) return null;
    // Of the books the name could mean, the first that has that chapter (or saying): "thomas 77" is the Gospel of
    // Thomas, not Infancy Thomas.
    const fits = (r) => (r.unit === 'sayings' ? chQ <= r.n : chQ <= (r.n ?? 1));
    const x = READY.find((r) => (matchesQ(r.name, null, nameQ) || norm(r.slug.replace(/-/g, ' ')).startsWith(norm(nameQ))) && fits(r));
    if (!x) return null;
    return x.unit === 'sayings' ? { tool: 'library', lib: x.slug, chapter: 1, from: chQ, label: `${x.name} ${chQ}` }
      : chQ <= x.n ? { tool: 'library', lib: x.slug, chapter: chQ, label: `${x.name} ${chQ}` } : null;
  })();
  const firstMatch = () => {
    if (!query || isRef) return null;
    const all = [...OT_SHELVES.flatMap((s) => s.books.map((x) => [bookBySlug(otSlug(x)), x])), ...NT_SHELVES.flatMap((s) => s.books.map((x) => [bookBySlug(x), bookBySlug(x).name]))];
    return all.find(([b, name]) => b && AVAILABLE.has(b.slug) && matches(name, b))?.[0] ?? null;
  };
  const ref = isRef ? parseReference(q) : null;
  const refOk = ref && !ref.error && AVAILABLE.has(ref.book.slug) && (!ref.book.only || ref.book.only.includes(ref.chapter));
  const submit = () => {
    if (libRef) { const { label, ...to } = libRef; go(to); setOpen(false); return undefined; } // eslint-disable-line no-unused-vars
    if (isRef) {
      if (!ref || ref.error) return setMsg(ref?.error ?? 'Try a reference like John 3:16.');
      if (!refOk) return setMsg(`${ref.book.name} ${ref.chapter} isn’t here yet.`);
      go(ref);
      setOpen(false);
      return undefined;
    }
    const b = single ?? firstMatch();
    if (b) { choose(b); return undefined; }
    // No Bible book has the name: the first book of Other writings that does ("thunder", "rulers").
    const lib = query && FOUND_SHELVES.flatMap((s) => s.books).find((x) => x.ready && matches(x.name, null));
    if (lib) { go({ tool: 'library', lib: lib.slug, chapter: 1 }); setOpen(false); }
    return undefined;
  };
  const openSearch = () => {
    viaSearch.current = true;
    if (open) popRef.current?.querySelector('.bp-q input')?.focus();
    else setOpen(true);
  };
  // Arrow keys: up and down walk the books in order (down the columns), left and right jump to the
  // neighboring column; in the chapter numbers they move along and between rows. Up from the first book
  // returns to the search box; up from the top row of chapters returns to the chosen book.
  const arrows = (e) => {
    const dirs = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    const dir = dirs[e.key];
    const el = e.target;
    if (!dir || !popRef.current || el.tagName === 'INPUT') return;
    const inBooks = el.classList.contains('bp-b');
    const inNums = !!el.closest('.bp-nums');
    if (!inBooks && !inNums) return;
    const all = [...popRef.current.querySelectorAll(inBooks ? '.bp-b' : '.bp-nums button')];
    const i = all.indexOf(el);
    const r = el.getBoundingClientRect();
    const near = (keep) => all.filter((x) => x !== el && keep(x.getBoundingClientRect()))
      .sort((a, b) => {
        const ra = a.getBoundingClientRect(); const rb = b.getBoundingClientRect();
        const d = (q) => (dir === 'left' || dir === 'right' ? Math.abs(q.top - r.top) * 3 + Math.abs(q.left - r.left) : Math.abs(q.left - r.left) * 3 + Math.abs(q.top - r.top));
        return d(ra) - d(rb);
      })[0];
    let to = null;
    if (inBooks) {
      if (dir === 'up') to = all[i - 1] ?? popRef.current.querySelector('.bp-q input');
      else if (dir === 'down') to = all[i + 1] ?? popRef.current.querySelector('.bp-nums button');
      else if (dir === 'left') to = near((q) => q.right <= r.left + 4);
      else to = near((q) => q.left >= r.right - 4);
    } else if (dir === 'left') to = all[i - 1];
    else if (dir === 'right') to = all[i + 1];
    else if (dir === 'down') to = near((q) => q.top >= r.bottom - 2);
    else to = near((q) => q.bottom <= r.top + 2) ?? (popRef.current.querySelector('.bp-b.on') ?? popRef.current.querySelector('.bp-b[aria-current="true"]'));
    if (to) { e.preventDefault(); to.focus(); }
  };
  const toggle = () => { viaSearch.current = false; setOpen((o) => !o); };

  const d = gridBook?.lib ? (gridBook.date ? { label: gridBook.date } : null) : gridBook && !isOT(gridBook) ? bookDate(gridBook.slug) : null;
  // Phones: a tapped book's chapters take over the sheet; otherwise they show only for a search that found one book.
  const phoneChapters = phone && !!pick && gridChapters.length > 1;
  // In Other writings the strip shows only a book you picked there.
  const onOther = view === 'other' && !query;
  const showChapters = gridBook && gridChapters.length > 1 && (!phone || phoneChapters || (query && single)) && (!phone || !onOther || !!pick);
  // Hovering another book previews its date in the footer (single-chapter books too); its chapters fade.
  const flying = fly && pick && !phone;
  // The chapters beside a book must fit in the visible panel, above the strip: once drawn, lift them (never above
  // the top) until their bottom is in view.
  useLayoutEffect(() => {
    const pop = popRef.current;
    const el = pop?.querySelector('.bp-fly');
    if (!flying || !el) return;
    // Never over the chapter strip pinned at the bottom; a long book (Psalms) goes straight to the top.
    const strip = pop.querySelector('.bp-ch');
    const bottom = pop.scrollTop + pop.clientHeight - (strip?.offsetHeight ?? 0) - 8;
    const top = pick?.chapters > 100 ? pop.scrollTop + 8 : Math.max(pop.scrollTop + 8, Math.min(fly.top, bottom - el.offsetHeight));
    el.style.top = `${top}px`;
  });
  // Hovering any book names it along the bottom: the open one too when its own chapters aren't showing there.
  const peek = !phone && hov && (hov.b?.slug !== gridBook?.slug || !showChapters) ? hov : null;
  const peekDate = peek?.b?.lib ? (peek.b.date ? { label: peek.b.date } : null) : peek?.b && !isOT(peek.b) ? bookDate(peek.b.slug) : null;
  // Opening the drawer: it scrolls to the book you're reading, and the jump chips start at its part.
  useEffect(() => {
    if (!open || !phone) return;
    // Its chapters open too, but only when they fit on one row (6 or fewer); a longer list would bury the books.
    const n = lib ? (lib.unit === 'sayings' ? 1 : lib.n) : book ? (book.only?.length ?? book.chapters) : 0;
    setExp(n > 1 && n <= 6 ? (lib ? `l:${lib.slug}` : `b:${book.slug}`) : null);
    setPsGroup(null);
    setPart(lib ? 'ap' : isOT(book) ? 'ot' : 'nt');
  }, [open, phone]); // eslint-disable-line react-hooks/exhaustive-deps
  const nowKey = useSyncExternalStore(subscribeNowPlaying, getNowPlaying, () => null); // the book being read aloud
  const chev = <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  // Phones: a drawer from the left with one long list of every book (Old Testament, New Testament, Apocryphal: the
  // Nag Hammadi gospels with the other gospels and the rest of Nag Hammadi last, all tagged NH), jump chips that scroll it, and a book's chapters opening right under it.
  // Psalms comes in three groups of fifty; every other book's chapters just run on.
  const expKey = (b) => (b ? `${b.lib ? 'l' : 'b'}:${b.slug}` : null);
  const chaptersOf = (b) => (b.only ?? Array.from({ length: b.chapters }, (_, i) => i + 1));
  const isHere = (b, c) => (b.lib ? lib?.slug === b.slug : !lib && b.slug === book?.slug) && c === chapter;
  const grid = (b) => {
    const all = chaptersOf(b);
    const big = all.length > 100;
    const groups = big ? [[1, 50], [51, 100], [101, all.length]] : null;
    const g = big ? (psGroup ?? groups.findIndex(([a, z]) => (isHere(b, chapter) ? chapter : 1) >= a && (isHere(b, chapter) ? chapter : 1) <= z)) : 0;
    const shown = big ? all.filter((c) => c >= groups[g][0] && c <= groups[g][1]) : all;
    return (
      <div className="pd-ch">
        {big && (
          <div className="pd-groups" role="tablist" aria-label={`${b.name}, in groups`}>
            {groups.map(([a, z], k) => <button key={a} type="button" role="tab" aria-selected={k === g} onClick={() => setPsGroup(k)}>{a}–{z}</button>)}
          </div>
        )}
        <div className="pd-grid">
          {shown.map((c) => {
            const here = isHere(b, c);
            return <button key={c} type="button" className={here ? 'here' : undefined} aria-current={here ? 'true' : undefined}
              onClick={() => { go(b.lib ? { tool: 'library', lib: b.slug, chapter: c } : { tool: 'text', book: b, chapter: c }); setOpen(false); }}><span>{c}</span></button>;
          })}
        </div>
      </div>
    );
  };
  const drow = (b, label, { here, count, soon, multi, key, tag }) => {
    const k = expKey(b);
    const opened = multi && exp === k;
    return (
      <div key={key ?? label} className={`pd-item${opened ? ' open' : ''}`}>
        <button type="button" className={`pb-row${here ? ' here' : ''}${soon ? ' off' : ''}`} aria-current={here ? 'true' : undefined}
          aria-expanded={multi ? opened : undefined} aria-disabled={soon ? 'true' : undefined} aria-label={`${label}${tag ? ', from Nag Hammadi' : ''}${soon ? ', coming soon' : ''}`}
          onClick={soon ? undefined : () => (multi ? (setExp(opened ? null : k), setPsGroup(null)) : choose(b))}>
          <span className="pb-name">{label}</span>
          {nowKey && nowKey === `${b?.lib ? 'l' : 'b'}:${b?.slug}` && <span className="pb-wave" title="Playing now"><Wave on /></span>}
          {tag && <span className="pb-tag" aria-hidden="true" title="Found at Nag Hammadi in 1945">{tag}</span>}
          <span className="pb-n" aria-hidden="true">{soon ? 'Coming' : count}</span>
          <span className="pb-acc" aria-hidden="true">{multi ? chev : null}</span>
        </button>
        {opened && grid(b)}
      </div>
    );
  };
  const dBible = (b, label) => {
    const avail = b && AVAILABLE.has(b.slug);
    const n = b?.only && b.only.length < b.chapters ? `${b.only.length}/${b.chapters}` : (b?.chapters ?? OT_CHAPTERS[label]);
    const count = n === 1 ? '' : n; // one chapter: no number, the book just opens
    const multi = avail && !((b.only ?? []).length === 1 || b.chapters === 1);
    return drow(b, label, { here: !lib && b?.slug === book?.slug, count, soon: !avail, multi, key: label });
  };
  const dLib = (x, pre = '', tag = null) => {
    const b = asBook(x);
    const multi = b.ready && b.unit !== 'sayings' && b.chapters > 1;
    return drow(b, b.name, { here: lib?.slug === b.slug, count: b.count > 1 ? b.count : '', soon: !b.ready, multi, key: pre + b.slug, tag });
  };
  // A shelf's books, with its small headings (which Bibles have them) when not searching; Nag Hammadi ones tagged NH.
  const shelfRows = (sh) => sh.books.filter((x) => matches(x.name, null)).flatMap((x) => [
    ...(x.head && !query ? [<div key={`h-${x.slug}`} className="pd-sub">{x.head}</div>] : []),
    dLib(x, '', x.nh ? 'NH' : null),
  ]);
  const onShelf = new Set(SHELVES.filter((sh) => sh.id !== 'nhlib').flatMap((sh) => sh.books.map((x) => x.slug)));
  const bibleGroups = (order, ot, part) => order.map((s, i) => ({ id: `pd-${part}${i}`, part, label: s.label,
    rows: s.books.map((x) => (ot ? [bookBySlug(otSlug(x)), x] : [bookBySlug(x), bookBySlug(x).name])).filter(([bk, n]) => matches(n, bk)).map(([bk, n]) => dBible(bk, n)) }));
  const nhBooks = [...new Map(NH_CODICES.flatMap((c) => c.texts).filter((x) => x.slug).map((x) => [x.slug, x])).keys()]
    .map((slug) => ALL_LIB.find((x) => x.slug === slug)).filter(Boolean);
  const drawerGroups = [
    ...bibleGroups(ORDER_OT, true, 'ot'), ...bibleGroups(ORDER_NT, false, 'nt'),
    ...SHELVES.filter((sh) => sh.id !== 'nhlib').map((sh) => ({ id: `pd-ap-${sh.id}`, part: 'ap', label: sh.name, rows: shelfRows(sh), legend: sh.more && !query })),
    // The rest of the Nag Hammadi texts we have (the gospels among them sit on the shelf above, tagged NH).
    { id: 'pd-nh', part: 'ap', label: 'More from Nag Hammadi', rows: nhBooks.filter((x) => !onShelf.has(x.slug) && matches(x.name, null)).map((x) => dLib(x, 'nh-', 'NH')) },
  ].filter((g) => g.rows.length);
  const PARTS = [['ot', 'Old Testament', 'OT'], ['nt', 'New Testament', 'NT'], ['ap', 'Apocryphal', 'Apocryphal']];
  // A jump button stays lit through its own scroll (which passes the sections in between); the spy takes over
  // again once the list has settled, or as soon as a finger touches it.
  const jumping = useRef({ on: false, t: 0 });
  const settle = (ms) => { const j = jumping.current; clearTimeout(j.t); j.t = setTimeout(() => { j.on = false; }, ms); };
  const jump = (part) => {
    const list = popRef.current?.querySelector('.pb-list');
    const at = list?.querySelector(`[data-part-start="${part}"]`);
    jumping.current.on = true;
    settle(1000);
    if (list && at) list.scrollTo({ top: at.offsetTop - 4, behavior: 'smooth' });
    setPart(part);
  };
  const spy = (e) => {
    if (jumping.current.on) { settle(160); return; }
    const list = e.currentTarget;
    const starts = [...list.querySelectorAll('[data-part-start]')];
    let cur = starts[0]?.dataset.partStart ?? 'ot';
    for (const el of starts) if (el.offsetTop <= list.scrollTop + list.clientHeight / 3) cur = el.dataset.partStart;
    if (list.scrollTop + list.clientHeight >= list.scrollHeight - 4) cur = starts.at(-1)?.dataset.partStart ?? cur;
    if (cur !== part) setPart(cur);
  };
  // Swiping the drawer back to the left closes it: it follows the finger, and past a third of a thumb's sweep it goes.
  const swipe = (() => {
    const st = drag.current;
    return {
      start: (e) => { const t = e.touches[0]; st.x = t.clientX; st.y = t.clientY; st.on = null; },
      move: (e) => {
        const t = e.touches[0]; const dx = t.clientX - st.x; const dy = t.clientY - st.y;
        if (st.on == null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) st.on = Math.abs(dx) > Math.abs(dy) && dx < 0;
        if (!st.on || !popRef.current) return;
        st.dx = Math.min(0, dx);
        popRef.current.style.transition = 'none';
        popRef.current.style.transform = `translateX(${st.dx}px)`;
      },
      end: () => {
        const el = popRef.current; if (!st.on || !el) { st.on = null; return; }
        st.on = null;
        el.style.transition = 'transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1)';
        if (st.dx < -70) { el.style.transform = 'translateX(-105%)'; setTimeout(() => setOpen(false), 200); }
        else el.style.transform = '';
        st.dx = 0;
      },
    };
  })();
  const phonePanel = open && phone && (
    <div ref={popRef} className="pb-sheet pd" role="dialog" aria-label="Choose a book and chapter"
      onTouchStart={swipe.start} onTouchMove={swipe.move} onTouchEnd={swipe.end} onTouchCancel={swipe.end}>
      <header className="pb-head pd-head"><span /><h2 className="pd-brand"><Logo height={17} /><span className="sr-only">Books</span></h2><button type="button" className="pb-x" aria-label="Close" onClick={() => setOpen(false)}><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg></button></header>
      <form className="pb-search" role="search" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        <input className="bp-q-input" type="search" value={q} placeholder="Book or verse, like John 3:16" aria-label="Find a book or go to a verse" autoComplete="off" spellCheck={false} enterKeyHint="go"
          onChange={(e) => { setQ(e.target.value); setMsg(''); }} />
      </form>
      {!query && (
        <nav className="pd-jump" aria-label="Jump to">
          {PARTS.filter(([id]) => drawerGroups.some((g) => g.part === id)).map(([id, name, short]) => (
            <button key={id} type="button" aria-pressed={part === id} aria-label={name} onClick={() => jump(id)}>{short}</button>
          ))}
        </nav>
      )}
      <div className="pb-list" onScroll={query ? undefined : spy} onTouchStart={() => { jumping.current.on = false; }}>
        {query && isRef && (
          <div className="pb-card">
            {libRef ? <button type="button" className="pb-row pb-go" onClick={submit}><span className="pb-name">Go to {libRef.label}</span><span className="pb-acc">{chev}</span></button>
              : refOk ? <button type="button" className="pb-row pb-go" onClick={submit}><span className="pb-name">Go to {ref.book.name} {ref.chapter}{ref.from ? `:${ref.from}${ref.to && ref.to !== ref.from ? `–${ref.to}` : ''}` : ''}</span><span className="pb-acc">{chev}</span></button>
              : <p className="pb-msg">{msg || (ref?.error ?? (ref ? `${ref.book.name} ${ref.chapter} isn’t here yet.` : 'Keep typing: a book, a chapter, a verse.'))}</p>}
          </div>
        )}
        {drawerGroups.map((g, i) => (
          <div key={g.id} id={g.id} data-part-start={i === 0 || drawerGroups[i - 1].part !== g.part ? g.part : undefined}>
            {(i === 0 || drawerGroups[i - 1].part !== g.part) && <h2 className="pd-part">{PARTS.find(([id]) => id === g.part)[1]}</h2>}
            {g.label && <h3 className="pb-sec">{g.label}</h3>}
            <div className="pb-card">{g.rows}</div>
            {g.legend && <p className="pd-legend"><span className="pb-tag" aria-hidden="true">NH</span> Found in the Nag Hammadi library</p>}
          </div>
        ))}
        {query && !isRef && !drawerGroups.length && <p className="pb-msg">No book matches “{q.trim()}”.</p>}
      </div>
    </div>
  );
  // Computers: the jump buttons scroll the one list to its part; scrolling lights the button for the part in view.
  const jumped = useRef(0);
  const jumpTo = (part, now = false) => {
    const box2 = popRef.current; if (!box2) return;
    const at = part === 'other' ? box2.querySelector('[data-part="other"]') : null;
    const top = at ? at.getBoundingClientRect().top - box2.getBoundingClientRect().top + box2.scrollTop - (box2.querySelector('.bp-top')?.offsetHeight ?? 0) : 0;
    box2.scrollTo({ top, behavior: now || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    setViewRaw(part); jumped.current = Date.now();
    requestAnimationFrame(() => box2.querySelector('.bp-q input')?.focus({ preventScroll: true }));
  };
  useEffect(() => {
    const box2 = popRef.current;
    if (!open || phone || !box2) return undefined;
    // The panel is just tall enough for the Bible; the Apocryphal books are below it, a scroll (or a jump) away.
    const fit = () => {
      const top = box2.querySelector('.bp-top')?.offsetHeight ?? 0;
      const bible = box2.querySelector('.bp-cols:not(.lb-cols)');
      const strip = box2.querySelector('.bp-ch')?.offsetHeight ?? 0;
      if (!bible) return;
      const want = top + bible.offsetHeight + strip + 18;
      box2.style.maxHeight = `${Math.min(want, innerHeight - box2.getBoundingClientRect().top - 12)}px`;
    };
    fit();
    addEventListener('resize', fit);
    // Opened from an Apocryphal book: start at that part.
    if (lib) requestAnimationFrame(() => jumpTo('other', true));
    const spy = () => {
      const at = box2.querySelector('[data-part="other"]');
      if (!at || Date.now() - jumped.current < 700) return;
      if (box2.scrollTop + box2.clientHeight >= box2.scrollHeight - 4) { setViewRaw('other'); return; } // at the end
      const line = box2.getBoundingClientRect().top + (box2.querySelector('.bp-top')?.offsetHeight ?? 0) + 40;
      setViewRaw(at.getBoundingClientRect().top <= line ? 'other' : 'bible');
    };
    box2.addEventListener('scroll', spy, { passive: true });
    return () => { box2.removeEventListener('scroll', spy); removeEventListener('resize', fit); box2.style.maxHeight = ''; };
  }, [open, phone]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = lib ? asBook(lib) : book;
  const curAll = cur && (!cur.lib || (cur.ready && cur.unit !== 'sayings')) ? (cur.only ?? Array.from({ length: cur.chapters }, (_, i) => i + 1)) : [];
  const curGroups = curAll.length > 100 ? Array.from({ length: Math.ceil(curAll.length / 50) }, (_, i) => curAll.slice(i * 50, i * 50 + 50)) : null;
  const curGi = curGroups ? (topG ?? Math.max(0, curGroups.findIndex((g) => g.includes(chapter)))) : 0;
  const topRow = curAll.length > 1 && (
    <div className="bp-top-ch" role="group" aria-label={`Chapters of ${cur.name}`}>
      {curGroups && (
        <div className="seg seg-sub bp-cgroups">
          {curGroups.map((g, i) => <button key={g[0]} type="button" aria-pressed={i === curGi} onClick={() => setTopG(i)}>{g[0]}–{g[g.length - 1]}</button>)}
        </div>
      )}
      <div className="bp-nums">
        {(curGroups ? curGroups[curGi] : curAll).map((c) => (
          <button key={c} type="button" aria-current={c === chapter ? 'true' : undefined}
            onClick={() => { go(cur.lib ? { tool: 'library', lib: cur.slug, chapter: c } : { tool: 'text', book: cur, chapter: c }); setOpen(false); }}>{c}</button>
        ))}
      </div>
    </div>
  );
  const panel = open && (
        <div ref={popRef} className={`bp-pop${phoneChapters ? ' chapters' : ''}`} role="dialog" aria-label="Choose a book and chapter" onKeyDown={arrows}
          onPointerDown={(e) => { if (fly && !e.target.closest('.bp-fly, .bp-b')) setFly(null); }}>
          {phone && <span className="grab" aria-hidden="true" />}
          {!phoneChapters && <div className="bp-top">
          {/* Phones: the testament switch sits on top, beside the close button; search sits under it, nearer the thumb. */}
          {phone && (
            <div className={`bp-tabs${query ? ' idle' : ''}`} role="group" aria-label="Testament" aria-disabled={query ? 'true' : undefined}>
              <button type="button" aria-pressed={testament === 'ot'} onClick={() => { setTestament('ot'); if (popRef.current) popRef.current.scrollTop = 0; }}>{view === 'other' ? 'Jewish' : 'Old Testament'}</button>
              <button type="button" aria-pressed={testament === 'nt'} onClick={() => { setTestament('nt'); if (popRef.current) popRef.current.scrollTop = 0; }}>{view === 'other' ? 'Christian' : 'New Testament'}</button>
            </div>
          )}
          {phone && <button type="button" className="bp-x" aria-label="Close" onClick={() => setOpen(false)}>✕</button>}
          <form className="bp-q" role="search" onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            <input type="search" value={q} placeholder={phone ? 'Find a book or verse' : 'Find a book, or go to a verse: John 3:16'} aria-label="Find a book or go to a verse"
              autoComplete="off" spellCheck={false} enterKeyHint="go"
              onChange={(e) => { setQ(e.target.value); setMsg(''); setPick(null); setFly(null); }}
              onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); (popRef.current?.querySelector('.bp-nums .hit') ?? popRef.current?.querySelector('.bp-go') ?? (query ? popRef.current?.querySelector('.bp-b:not(.off)') : popRef.current?.querySelector('.bp-b[aria-current="true"]')) ?? popRef.current?.querySelector('.bp-b'))?.focus(); } }} />
          </form>
          {/* Computers: every book in one list; these jump to its parts (and light up for the part in view). */}
          <div className={`seg bp-view${query ? ' idle' : ''}`} role="group" aria-label={phone ? 'Show the books' : 'Jump to'}>
            <button type="button" aria-pressed={view === 'bible'} onClick={() => (phone ? setView('bible') : jumpTo('bible'))}>Bible</button>
            <button type="button" aria-pressed={view === 'other'} onClick={() => (phone ? setView('other') : jumpTo('other'))}>Apocryphal</button>
          </div>
          {/* Computers: the open book's chapters, first in the panel and pinned (the panel's button names the book), for
              the likeliest move: another chapter of it.
              Hovering other books never changes it; picking one pops its chapters out beside it. */}
          {!phone && topRow}
          </div>}
          {isRef && (!phone || ref?.from || !chHit) && (
            <div className="bp-ref">
              {libRef ? <button type="button" className="bp-go" onClick={submit}>Go to {libRef.label} <span aria-hidden="true">↵</span></button> : refOk
                ? <button type="button" className="bp-go" onClick={submit}>Go to {ref.book.name} {ref.chapter}{ref.from ? `:${ref.from}${ref.to && ref.to !== ref.from ? `–${ref.to}` : ''}` : ''} <span aria-hidden="true">↵</span></button>
                : <p className="bp-msg">{msg || (ref?.error ?? (ref ? `${ref.book.name} ${ref.chapter} isn’t here yet.` : 'Keep typing: a book, a chapter, a verse.'))}</p>}
            </div>
          )}
          {msg && !isRef && <p className="bp-msg">{msg}</p>}
          {/* The Bible: its table of contents. Typing searches both lists, the Bible's first. */}
          {!phoneChapters && (!phone || view === 'bible' || query) && (
            <div className="bp-cols" onMouseLeave={() => setHov(null)}>
              {otS.some(Boolean) && (!phone || query || testament === 'ot') && <div className="bp-col"><h3>Old Testament</h3>{!phone && !query ? deskTable(bibleCols(ORDER_OT, true, 3), 'ot') : <div className="bp-list">{otS}</div>}</div>}
              {ntS.some(Boolean) && (!phone || query || testament === 'nt') && <div className="bp-col"><h3>New Testament</h3>{!phone && !query ? deskTable(bibleCols(ORDER_NT, false, 2), 'nt') : <div className="bp-list">{ntS}</div>}</div>}
              {query && !otS.some(Boolean) && !ntS.some(Boolean) && !libHits && <p className="bp-msg">No book matches “{(isRef ? nameQ : q).trim()}”.</p>}
            </div>
          )}
          {/* Other writings: books outside the canon, on shelves around each testament. */}
          {!phoneChapters && ((!phone && !query) || view === 'other' || (query && libHits)) && (
            <>
              {query ? <p className="lb-div">Apocryphal · outside the canon</p> : !phone && (
                // Where the Apocryphal books start (the jump button's target).
                <div className="bp-part" data-part="other" aria-hidden="true" />
              )}
              <div className="bp-cols lb-cols" onMouseLeave={() => setHov(null)}>
                {libOt.some(Boolean) && (!phone || query || testament === 'ot') && <div className="bp-col"><h3>Jewish writings <small>mostly 300 BCE–100 CE</small></h3>{!phone && !query ? deskTable(libCols('ot'), 'bp-libt') : <div className="bp-list">{libOt}</div>}</div>}
                {libNt.some(Boolean) && (!phone || query || testament === 'nt') && <div className="bp-col"><h3>Early Christian writings <small>50–400 CE</small></h3>{!phone && !query ? deskTable(libCols('nt'), 'bp-libt') : <div className="bp-list">{libNt}</div>}</div>}
              </div>
            </>
          )}
          {flying && (
            <div key={pick.slug} className="bp-fly" role="group" aria-label={`Chapters of ${pick.name}`} style={{ top: fly.top, left: fly.left }}>
              <span className="bp-chname">{pick.name}{d && <small> · {d.label}</small>}</span>
              {groupBar}
              <div className="bp-nums">
                {shown.map((c) => (
                  <button key={c} type="button" aria-current={(pick.lib ? lib?.slug === pick.slug : pick.slug === book.slug) && c === chapter ? 'true' : undefined} onClick={() => toChapter(c)}>{c}</button>
                ))}
              </div>
            </div>
          )}
          {/* While a book's chapters pop out beside it, the strip keeps its place (so nothing above it moves) and still
              names the book under the pointer, but hides its numbers, so the same numbers never show twice. */}
          {/* Computers: the strip is always there, one height, so the list above never jumps as it fills and empties. */}
          {/* Phones only: computers have no strip; a book's chapters pop out beside it. */}
          {phone && (showChapters || peek) && (
            <div className={`bp-ch${phoneChapters ? ' full' : ''}${peek ? ' peek' : ''}${flying ? ' flying' : ''}`} role="group" aria-label={showChapters ? `Chapters of ${gridBook.name}` : undefined}>
              {peek && <span className="bp-chname bp-peek" aria-hidden="true">{peek.name}{peekDate ? <small> · {peekDate.label}</small> : peek.b && AVAILABLE.has(peek.b.slug) ? null : <small> · coming soon</small>}</span>}
              {phoneChapters && (
                <div className="bp-chbar">
                  <button type="button" className="bp-back" onClick={() => setPick(null)}><span aria-hidden="true">‹</span> Books</button>
                  <button type="button" className="bp-x" aria-label="Close" onClick={() => setOpen(false)}>✕</button>
                </div>
              )}
              {!peek && gridBook && (showChapters || !phone) && <span className="bp-chname">{gridBook.name}{d && <small> · {d.label}</small>}</span>}
              {showChapters && groupBar}
              {showChapters && <div className="bp-nums">
                {shown.map((c) => (
                  <button key={c} type="button" className={c === chHit ? 'hit' : undefined} aria-current={(gridBook.lib ? lib?.slug === gridBook.slug : gridBook.slug === book.slug) && c === chapter ? 'true' : undefined} onClick={() => toChapter(c)}>{c}{c === chHit && !ref?.from && <span className="bp-enter" aria-hidden="true"> ↵</span>}</button>
                ))}
              </div>}
            </div>
          )}
        </div>
  );
  return (
    <div className={`bp${open ? ' open' : ''}`} ref={box}>
      <button type="button" className={`bp-btn${compact ? ' compact' : ''}`} aria-expanded={open} aria-haspopup="dialog" onClick={toggle}>
        <span className="bp-label"><span className="bp-bk">{lib ? lib.name : book.name}</span>{(lib ? lib.unit !== 'sayings' && lib.n > 1 : book.chapters > 1) && <span className="bp-cn"> {chapter}</span>}</span>
        <svg className="op-chev" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {search && (
        <button type="button" className="bp-find" aria-label="Find a book or verse" title="Find a book or verse" onClick={() => { if (open && viaSearch.current) setOpen(false); else { raiseKeyboard(); openSearch(); } }}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
      )}
      {open && (phone ? createPortal(<>
        <div className="bp-scrim" aria-hidden="true" onClick={() => setOpen(false)} />
        {phonePanel}
      </>, document.body) : panel)}
    </div>
  );
}


