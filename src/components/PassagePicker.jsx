import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { GOSPELS } from '../data/gospels.js';

const SHORT = { mt: 'Mt', mk: 'Mk', lk: 'Lk' };
const ABBR = { mt: ['mt', 'matt', 'matthew'], mk: ['mk', 'mark'], lk: ['lk', 'luke'], sk: ['sam', 'kgs'], ch: ['chr', 'chron'] };
// Kings & Chronicles references name their own book ("2 Kings 22:3"), so they need no short label.

// A searchable passage list. Type words from the title ("sower"), a reference ("4:3"),
// or a reference in any Gospel ("Mk 1:16") to find the passage that contains it.
export default function PassagePicker({ passages, writer, value, onPick, inputId, sources = [], order = null, autoFocus = false, onClose }) {
  // Every book of the order, in the order of writing: sources, you, and those who wrote after you (shown faint: they
  // aren't on your desk).
  const cols = order?.includes(writer) ? order : [...sources, writer];
  const later = (g) => cols.indexOf(g) > cols.indexOf(writer);
  const id = useId();
  const input = useRef(null);
  const list = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { if (autoFocus) input.current?.focus(); }, [autoFocus]);
  // Keep the list on screen: it can be wider than the field, so place it from where the field actually sits.
  useLayoutEffect(() => {
    const el = list.current;
    if (!open || !el) return;
    const box = el.parentElement.getBoundingClientRect();
    const w = Math.min(Math.max(660, box.width), innerWidth - 32);
    // Under the field, starting at its left edge; nudged left only if it would run off the screen.
    const left = Math.max(16, Math.min(box.left, innerWidth - 16 - w)) - box.left;
    Object.assign(el.style, { left: `${left}px`, right: 'auto', width: `${w}px` });
  });
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const [chosen, setChosen] = useState(null); // the passage just picked: its check pops and its row lights before the list closes

  const current = passages.find((p) => p.n === value);
  const label = (p) => `${p.refs[writer]} · ${p.title}`;
  const shown = useMemo(() => filter(passages, q, writer), [passages, q, writer]);

  // When the list opens on the full set, start at the current passage.
  useEffect(() => {
    if (!open) return;
    const i = q ? 0 : Math.max(0, shown.findIndex((p) => p.n === value));
    setActive(i);
  }, [open, q, shown, value]);
  // Opening on the full list: the current passage sits near the top, just under the column names (not at the bottom
  // edge); after that, the keyboard's row is kept in view.
  const placed = useRef(false);
  useEffect(() => {
    const el = list.current;
    if (!open || !el) { placed.current = false; return; }
    const row = el.querySelector(`[data-i="${active}"]`);
    if (!row) return;
    if (!placed.current && !q && row.classList.contains('current')) {
      placed.current = true;
      const key = el.querySelector('.picker-key');
      // ...with most of the row above it still showing, so it's plain there's more above
      const prev = row.previousElementSibling?.matches('[role="option"]') ? row.previousElementSibling.offsetHeight : 0;
      el.scrollTop += row.getBoundingClientRect().top - el.getBoundingClientRect().top - (key?.offsetHeight ?? 0) - Math.round(prev * 0.6) - 6;
      return;
    }
    row.scrollIntoView({ block: 'nearest' });
  }, [open, active, q]);

  const close = () => { setOpen(false); setQ(''); setChosen(null); input.current?.blur(); };
  // A new passage: like the authoring menu, its check pops in and the row lights; the desk changes behind, then the
  // list closes, so the choice is seen confirmed. Picking the current one just closes.
  const pick = (p) => {
    if (chosen) return;
    if (!p || p.n === value) { close(); return; }
    setChosen(p.n);
    const wait = matchMedia('(prefers-reduced-motion: reduce)').matches ? 120 : 320;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      onPick(p);
      requestAnimationFrame(() => setTimeout(close, wait));
    }));
  };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) setOpen(true); else setActive((a) => Math.min(a + 1, shown.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (open) pick(shown[active]); else setOpen(true); }
    else if (e.key === 'Escape') { if (open) { e.preventDefault(); setOpen(false); setQ(''); } onClose?.(); }
  };

  return (
    <div className="picker">
      <input
        ref={input}
        id={inputId ?? `${id}-in`}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={open && shown[active] ? `${id}-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        value={open ? q : current ? label(current) : ''}
        placeholder={open && current ? label(current) : 'Search passages'}
        onFocus={() => { setOpen(true); setQ(''); }}
        onClick={() => setOpen(true)}
        onBlur={() => { if (chosen) return; setOpen(false); setQ(''); onClose?.(); }}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onKeyDown={onKey}
      />
      {open && (
        // Columns in the order of writing: each source's reference, then the book you're authoring, with the
        // passage's title and your own reference under it, beside a bar in your book's color.
        <ul className="picker-list picker-cols" id={`${id}-list`} role="listbox" ref={list} aria-label="Passages"
          style={{ gridTemplateColumns: `18px ${cols.map((g) => (g === writer ? 'minmax(0, 1fr)' : 'max-content')).join(' ')}`, '--wc': GOSPELS[writer].color }}>
          <li className="picker-key" role="presentation" aria-hidden="true">
            <span />
            {cols.map((g) => (g === writer
              ? <span key={g} className="pk-col pk-you" style={{ color: GOSPELS[g].color }}>{GOSPELS[g].name} · authoring</span>
              : <span key={g} className={`pk-col${later(g) ? ' pk-later' : ''}`} style={{ color: GOSPELS[g].color }}>{SHORT[g] ?? GOSPELS[g].name}{later(g) && <small> · after you</small>}</span>))}
          </li>
          {shown.length === 0 && <li className="picker-none">No passage matches “{q}”.</li>}
          {shown.map((p, i) => (
            <li
              key={p.n}
              id={`${id}-${i}`}
              data-i={i}
              role="option"
              aria-selected={i === active}
              className={`${p.n === (chosen ?? value) ? 'current' : ''}${chosen === p.n ? ' picked' : ''}` || undefined}
              aria-current={p.n === value ? 'true' : undefined}
              onMouseDown={(e) => { e.preventDefault(); pick(p); }}
              onMouseMove={() => setActive(i)}
            >
              <span className="pk-check" aria-hidden="true">{p.n === (chosen ?? value) ? '✓' : ''}</span>
              {cols.map((g) => (g === writer ? (
                <span key={g} className={`picker-main${p.refs[writer] ? '' : ' off'}`}>
                  <i className="pk-bar" aria-hidden="true" />
                  <span>
                    <span className="picker-title">{p.title}</span>
                    {p.refs[writer] ? <span className="picker-ref">{p.refs[writer]}</span> : <span className="picker-ref none">not in {GOSPELS[writer].name}</span>}
                  </span>
                </span>
              ) : (
                <span key={g} className={`picker-src${later(g) ? ' later' : ''}`}>
                  {p.refs[g]
                    ? <><i className="pk-tick" style={{ background: GOSPELS[g].color }} aria-hidden="true" /><span className="sr-only">{GOSPELS[g].name}{later(g) ? ', after you,' : ''} </span>{p.refs[g]}</>
                    : <span className="pk-none" aria-label={`Not in ${GOSPELS[g].name}`}>—</span>}
                </span>
              )))}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function filter(passages, q, writer) {
  const s = q.trim().toLowerCase();
  if (!s) return passages;
  // A verse reference, optionally with a Gospel: "4:3", "mk 1:16", "luke 5:1"
  const m = s.match(/^(?:([a-z]+)\.?\s*)?(\d+)(?::(\d+))?$/);
  if (m) {
    const g = m[1] ? Object.keys(ABBR).find((k) => ABBR[k].some((a) => a.startsWith(m[1]) || m[1].startsWith(a))) : writer;
    if (g && SHORT[g]) { // chapter:verse numbers only (Kings & Chronicles spans also carry the book)
      const c = +m[2], v = m[3] ? +m[3] : null;
      const hits = passages.filter((p) => {
        const sp = p.span[g];
        if (!sp) return false;
        const [c1, v1, c2, v2] = sp;
        if (v == null) return c >= c1 && c <= c2;
        return (c > c1 || (c === c1 && v >= v1)) && (c < c2 || (c === c2 && v <= v2));
      });
      if (hits.length) return hits;
    }
  }
  const words = s.split(/\s+/);
  return passages.filter((p) => {
    const hay = `${p.title} ${Object.entries(p.refs).map(([g, r]) => `${ABBR[g].join(' ')} ${r}`).join(' ')}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
