import { useEffect, useRef, useState } from 'react';
import { useMedia } from '../hooks/useMedia.js';
import About, { aboutScope, ABOUT_TITLE } from './About.jsx';
import { SUGGEST_URL } from '../config.js';
import { aboutUrl } from '../lib/reference.js';
import { PHONE_600 } from '../lib/phone.js';

// The first sentence of a paragraph, short, as a row's hint.
const hint = (id) => HINT[id.replace(/^about-/, '')] ?? null;
const firstSentence = (p) => { const t = (p?.textContent ?? '').trim().split(/(?<=[.!?])\s/)[0] ?? ''; return t.length > 70 ? `${t.slice(0, 68).replace(/\s+\S*$/, '')}…` : t; };
const svg = (d) => <svg viewBox="0 0 24 24" width="17" height="17"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const ICON = {
  nt: svg('M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3zM17 20a2 2 0 0 0 2-2V6'),
  example: svg('M12 3l2.4 5 5.6.6-4.2 3.8 1.2 5.6L12 15.3 7 18l1.2-5.6L4 8.6 9.6 8z'),
  reading: svg('M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'),
  manuscripts: svg('M7 3.5h10v17H7zM10 8h4M10 12h4M10 16h2'),
  timeline: svg('M3 12h18M7 12V8M12 12v6M17 12V6'),
  score: svg('M4 18a8 8 0 1 1 16 0M12 18l4-6'),
  editions: svg('M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z'),
  bsb: svg('M4 6h9M8.5 4v2M6 6c0 4 3 7 6 8M11 6c0 3-3 6.5-6 8M13 20l4-9 4 9M14.5 17h5'),
  phone: svg('M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z'),
  quotations: svg('M7 7h4v4c0 3-2 5-4 6M15 7h4v4c0 3-2 5-4 6'),
  words: svg('M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20'),
  ot: svg('M6 4h12v16l-6-4-6 4z'),
  dh: svg('M5 5h4v14H5zM10 5h4v14h-4zM15 5h4v14h-4z'),
  library: svg('M4 20V6M8 20V4M12 20V8l4-3 4 15'),
  'reading-list': svg('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01'),
  suggest: svg('M4 5h16v11H9l-5 4z'),
  install: svg('M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14'),
  open: svg('M8 9l-4 3 4 3M16 9l4 3-4 3M13.5 6l-3 12'),
  sources: svg('M6 4h9l3 3v13H6zM9 11h6M9 15h6'),
  name: svg('M12 3l7 18M12 3L5 21M8 14h8'),
  dot: svg('M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'),
};

// The topic list's short hints, written for the list (a topic without one shows its first sentence).
const HINT = {
  app: 'The buttons and menus, quickly', nt: 'What the shading on each word means', example: 'Mark 1:1, word by word',
  reading: 'Dotted, amber, red: what each says', quotations: 'Where the Old Testament is quoted', words: 'Every place a Greek word appears',
  manuscripts: 'The early copies behind the evidence', score: 'How each word’s number is figured', editions: 'Four printed Greek texts, compared',
  translation: 'Why this English translation', bsb: 'Why this English translation', ot: 'All 39 books, in English and Hebrew',
  dh: 'The stories the Torah tells twice', library: 'Books from outside the Bible', 'reading-list': 'Books to go deeper',
  suggest: 'A mistake or an idea? Tell us', install: 'Use it like an app', phone: 'The buttons and menus, quickly', open: 'No ads, no accounts, public code',
  sources: 'Where every piece comes from', name: 'Why “Attested”?',
};
// The list's opening tiles: counts from Attested's own data (see the comment by each).
const TILES = [
  ['188', 'early Greek copies behind the evidence'], // public/data/witnesses.json: witnesses
  ['195', 'Gospel passages side by side'], // public/data/parallels/index.json: passages
  ['66', 'Bible books, in English and the originals'],
  ['39', 'other early writings to read'], // src/data/library.js: SHOWN books
];

// "How it works" floats over the page, so closing it leaves you exactly where you were.
export default function ExplainerDialog({ catalog, anchor: routeAnchor, onClose, book }) {
  // Phones: a topic chosen from the list opens right here, in the sheet's own state (the address follows along, but
  // the sheet doesn't wait on it). A new address from outside (a link elsewhere) takes over again.
  const [local, setLocal] = useState(null);
  const [dir, setDir] = useState(0); // 1: a topic slid in from the right; -1: back to the list from the left
  useEffect(() => { setLocal(null); setDir(0); }, [routeAnchor]);
  const anchor = local ?? routeAnchor;
  const body = useRef(null);
  const closeBtn = useRef(null);
  const phone = useMedia(PHONE_600);
  // Phones: the header names the section you're reading, and its chevron lists them all.
  const [sections, setSections] = useState([]);
  const [here, setHere] = useState(null);
  const [open, setOpen] = useState(false);
  // Phones, opened on the whole guide: a list of its topics (the iOS grouped list), each opening on its own.
  const [topics, setTopics] = useState([]);
  const drag = useRef(null);
  const [oneTitle, setOneTitle] = useState(null);
  const toggle = useRef(null);
  useEffect(() => {
    const el = body.current;
    if (!el) return undefined;
    const list = [...el.querySelectorAll('.about > section[id]')].filter((s) => s.offsetParent !== null).map((s) => ({ id: s.id, title: s.querySelector('h2')?.textContent ?? '' }));
    setSections(list);
    // Opened at one part: the header names that part, and scrolling doesn't change it.
    const one = el.querySelector('.about-one [data-only]');
    if (one) {
      setHere(one.id);
      setOneTitle(one.dataset.title ?? one.querySelector('h2, h3')?.textContent ?? ''); // data-title: a short header where the text repeats the long one
      return undefined;
    }
    setOneTitle(null);
    // Sections with parts get a group of their own; runs of single sections share one group, each a row.
    const groups = [];
    for (const sec of el.querySelectorAll('.about > section[id]')) {
      const title = sec.querySelector('h2')?.textContent ?? '';
      const parts = [...sec.querySelectorAll(':scope [id]')].filter((x) => x.querySelector('h3'));
      if (parts.length) {
        groups.push({ id: sec.id, title, rows: [{ id: sec.id, title: 'Overview', sub: hint(sec.id) ?? firstSentence(sec.querySelector(':scope > p')) },
          ...parts.map((x) => ({ id: x.id, title: x.querySelector('h3').textContent, sub: hint(x.id) ?? firstSentence(x.querySelector('p')) }))] });
      } else {
        const row = { id: sec.id, title, sub: hint(sec.id) ?? firstSentence(sec.querySelector(':scope > p')) };
        const last = groups[groups.length - 1];
        if (last?.singles) last.rows.push(row); else groups.push({ id: `${sec.id}-g`, title: groups.length ? 'More' : '', singles: true, rows: [row] });
      }
    }
    setTopics(groups);
    const onScroll = () => {
      const top = el.getBoundingClientRect().top + 40;
      let cur = null;
      for (const s of list) { const t = document.getElementById(s.id); if (t && t.getBoundingClientRect().top <= top) cur = s.id; }
      setHere(cur);
    };
    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [anchor]);
  const jump = (id) => {
    setOpen(false);
    // Showing one part: open the chosen one the same way, through its link.
    if (oneTitle !== null) { const a = document.createElement('a'); a.href = aboutUrl(id.replace(/^about-/, '')); document.body.append(a); a.click(); a.remove(); toggle.current?.focus(); return; }
    document.getElementById(id)?.scrollIntoView({ block: 'start' });
    toggle.current?.focus();
  };
  const current = oneTitle ? { title: oneTitle } : sections.find((s) => s.id === here);
  const title = phone ? 'How Attested works' : ABOUT_TITLE[aboutScope(anchor)];
  useEffect(() => { if (body.current) body.current.scrollTop = 0; }, [anchor]); // a new topic starts at its top
  const landing = phone && !oneTitle && (!anchor || anchor === 'about' || anchor === 'about-app');
  // A topic replaces the list in history (not stacked on it), so × always closes the sheet instead of stepping back
  // to the list; "All topics" is the way back, shown only on a topic opened from that list (a BSB link elsewhere opens
  // the topic on its own, with just ×).
  const open1 = (id) => {
    const next = id ?? 'about';
    setDir(id ? 1 : -1);
    setLocal(next);
    try { history.replaceState({ ...history.state, fromList: !!id }, '', aboutUrl(id ? id.replace(/^about-/, '') : undefined)); } catch { /* the sheet works without it */ }
  };
  const sheetTouch = phone ? {
    // Only the top bar drags the sheet down: pulling the list itself just scrolls it (and bounces), as in iOS.
    onTouchStart: (e) => { if (!e.target.closest('.dlg-head, .dlg-grab')) return; drag.current = e.touches[0].clientY; },
    onTouchMove: (e) => { if (drag.current == null) return; const dy = Math.max(0, e.touches[0].clientY - drag.current); e.currentTarget.style.transform = `translateY(${dy}px)`; e.currentTarget.style.transition = 'none'; },
    onTouchCancel: (e) => { drag.current = null; e.currentTarget.style.transform = ''; },
    onTouchEnd: (e) => {
      const el = e.currentTarget;
      const dy = drag.current == null ? 0 : e.changedTouches[0].clientY - drag.current;
      drag.current = null;
      el.style.transition = 'transform 0.22s ease';
      if (dy > 90) { el.style.transform = 'translateY(100%)'; setTimeout(onClose, 200); } else el.style.transform = '';
    },
  } : {};

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (document.querySelector('.dlg-toc')) { setOpen(false); toggle.current?.focus(); } else onClose();
    };
    addEventListener('keydown', onKey, true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // keep the page behind from scrolling
    closeBtn.current?.focus();
    return () => { removeEventListener('keydown', onKey, true); document.body.style.overflow = prev; };
  }, [onClose]);

  return (
    <div className="dlg-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`dlg${phone ? ' dlg-sheet' : ''}${landing ? ' landing' : ''}`} role="dialog" aria-modal="true" aria-labelledby="dlg-title" {...sheetTouch}>
        {phone && <div className="dlg-grab" aria-hidden="true" />}
        <div className="dlg-head">
          {phone && oneTitle && (local ? dir === 1 : history.state?.fromList) && <button type="button" className="dlg-back" onClick={() => open1(null)}><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>All topics</button>}
          {/* Opened on one subject (a link from the text): the subject itself is the header. */}
          {oneTitle
            ? <h2 id="dlg-title">{oneTitle}</h2>
            : phone && current
              ? <h2 id="dlg-title" className="dlg-where"><small>{title}</small><span>{current.title}</span></h2>
              : <h2 id="dlg-title">{title}</h2>}
          {/* A section menu only where there are enough sections to need one (phones' How it works has two). */}
          {phone && !oneTitle && sections.length > 3 && (
            <button ref={toggle} type="button" className={`jump-toggle${open ? ' open' : ''}`} aria-expanded={open} aria-controls="dlg-toc"
              aria-label={open ? 'Hide sections' : 'Go to a section'} onClick={() => setOpen((o) => !o)}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          )}
          {SUGGEST_URL && (
            <a className="dlg-feedback" href={SUGGEST_URL} target="_blank" rel="noopener" title="Report a mistake or suggest something (opens a short form)">
              Send feedback ↗
            </a>
          )}
          <button ref={closeBtn} type="button" className="close" aria-label="Close" onClick={onClose}><svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
        </div>
        {phone && open && (
          <ul id="dlg-toc" className="dlg-toc th-menu">
            {sections.map((x) => (
              <li key={x.id}>
                <a href={`#${x.id}`} aria-current={x.id === here ? 'true' : undefined} onClick={(e) => { e.preventDefault(); jump(x.id); }}>{x.title}</a>
              </li>
            ))}
          </ul>
        )}
        <div className={`dlg-body${dir === 1 ? ' push-in' : dir === -1 ? ' push-back' : ''}`} ref={body} key={phone ? anchor : undefined}>
          {landing && (
            <div className="dlg-home">
              <p className="dlg-kick">Attested</p>
              <h2 className="dlg-big">How Attested works</h2>
              <p className="dlg-lead">Every word shows how well the earliest copies agree on it. Pick a topic; swipe down or tap × to get back to your reading.</p>
              <div className="dlg-tiles">{TILES.map(([n, t]) => <p key={t} className="dlg-tile"><b>{n}</b><span>{t}</span></p>)}</div>
              {topics.map((g) => (
                <section key={g.id} className="dlg-grp">
                  {g.title && <h3>{g.title}</h3>}
                  <ul>
                    {g.rows.map((r) => (
                      <li key={r.id}><button type="button" onClick={() => open1(r.id)}>
                        <span className="dlg-ic" aria-hidden="true">{ICON[r.id.replace(/^about-/, '')] ?? ICON.dot}</span>
                        <span className="dlg-rt">{r.title}{r.sub && <small>{r.sub}</small>}</span>
                        <svg className="dlg-chev" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      </button></li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
          <About catalog={catalog} book={book} anchor={anchor} scroller={body} />
        </div>
      </div>
    </div>
  );
}
