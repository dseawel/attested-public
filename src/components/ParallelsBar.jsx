import { useEffect, useRef, useState } from 'react';
import { GOSPELS, PSETS, orderById } from '../data/gospels.js';
import SourcesMenu from './SourcesMenu.jsx';
import { EditorSwitch } from './EditorSlot.jsx';

// The Parallels tool's controls, on one line: which set (the Gospels, or Kings & Chronicles), then the order its
// books were written in, read as a chain ("Mark → Matthew → Luke") where the book you're authoring is marked and
// any other is a click away; the ⌄ after it changes the order. Then the explainers.
export default function ParallelsBar({ route, go, prefs, setPrefs, index, writer, passageId, folded, pset = PSETS.gospels }) {
  const kings = pset.id === 'kings';
  const orderId = prefs[pset.pref];
  const writerKey = kings ? 'kwriter' : 'pwriter';
  // When something other than this menu changes who you're authoring (a spine on the desk), flash the menu.
  const [flash, setFlash] = useState(0);
  useEffect(() => {
    let t;
    const on = () => { setFlash((n) => n + 1); clearTimeout(t); t = setTimeout(() => setFlash(0), 2200); };
    addEventListener('gp-writer-flash', on);
    return () => { removeEventListener('gp-writer-flash', on); clearTimeout(t); };
  }, []);
  const fl = flash ? ` flash f${flash % 2}` : '';
  // Switch who's writing, staying on this passage if that Gospel has it.
  const toWriter = (w) => {
    setPrefs({ [writerKey]: w });
    const cur = (index?.passages ?? []).find((p) => p.n === passageId);
    go({ tool: 'parallels', passage: cur?.refs[w] ? passageId : null, writer: w });
  };

  // A new order puts you at the desk of whoever wrote last in it.
  const toOrder = (id) => {
    const o = orderById(id);
    setPrefs({ [pset.pref]: o.id });
    toWriter(o.order[o.order.length - 1]);
  };
  const cur = (index?.passages ?? []).find((p) => p.n === passageId);
  // Which retellings to compare: the first three Gospels, or Chronicles with Samuel–Kings. Folded, the labels shorten.
  const setSwitch = (short) => (
    <div className={`seg pset${short ? ' bf-pset' : ' pset-pills'}`} role="group" aria-label="Compare">
      {Object.values(PSETS).map((x) => (
        <button key={x.id} type="button" aria-pressed={pset.id === x.id} aria-label={x.label}
          onClick={() => { if (x.id !== pset.id) { setPrefs({ pset: x.id }); go({ tool: 'parallels', passage: null, writer: null }); } }}>
          <span className="pset-mark" aria-hidden="true">{x.books.map((g) => <i key={g} style={{ background: GOSPELS[g].color }} />)}</span>
          {x.id === 'kings' && !short
            ? <span><span className="pset-full">{x.label}</span><span className="pset-short" aria-hidden="true">Kings &amp; Chron.</span></span>
            : <span aria-hidden={short || undefined}>{short && x.id === 'kings' ? 'Kings & Chron.' : x.label}</span>}
        </button>
      ))}
    </div>
  );
  const line = (
    <OrderLine order={orderById(orderId)} orders={pset.orders} writer={writer} flash={fl} cur={cur}
      onWriter={toWriter} onOrder={toOrder} />
  );
  if (folded) {
    return (
      <>
        {setSwitch(true)}
        <div className="bar-fold">{line}</div>
        <EditorSwitch />
        <SourcesMenu route={route} kings={kings} />
      </>
    );
  }

  return (
    <>
      {/* What you're comparing, as a pill switch (no tab row, so no rule under it), with the explainers at the end. */}
      <div className="par-sets">
        {setSwitch(false)}
        <span className="par-sets-rule" aria-hidden="true" />
        {line}
        <span className="par-sets-gap" />
        {/* One ? for everything that steps back from the passage: deeper pages, the English, where it comes from. */}
        <EditorSwitch />
        <SourcesMenu route={route} kings={kings} />
      </div>
    </>
  );
}

// The order of authorship as a chain. Each book is a button: the one you're authoring is outlined in its color with
// a pen; click another to author it (a book that doesn't tell this passage takes you to its first). The chevron is
// the order menu itself, a real select over the icon, so it opens natively everywhere.
function OrderLine({ order, orders, writer, flash, cur, onWriter, onOrder }) {
  return (
    <div className="ol-line" role="group" aria-label={`Order of authorship: ${order.label}. You’re authoring ${GOSPELS[writer]?.name}`}>
      {order.order.map((g, i) => {
        const me = g === writer;
        return (
          <span key={g} className="ol-step">
            {i > 0 && <span className="ol-arrow" aria-hidden="true">→</span>}
            <button type="button" className={`ol-book${me ? ` me${flash}` : ''}`} aria-pressed={me}
              style={{ '--bc': GOSPELS[g].color }}
              title={me ? `You’re authoring ${GOSPELS[g].name}` : `Author ${GOSPELS[g].name}${cur && !cur.refs[g] ? ' (it doesn’t tell this passage)' : ''}`}
              onClick={() => { if (!me) onWriter(g); }}>
              <i className="ol-dot" aria-hidden="true" />
              {GOSPELS[g].name}
            </button>
          </span>
        );
      })}
      <OrderMenu order={order} orders={orders} onOrder={onOrder} />
    </div>
  );
}

// The order menu: each order drawn like the chain itself (colored bars, arrows), the current one checked. Choosing
// one makes you the author of its last book, so that book carries the pen, as in the chain. Arrow keys move, Enter picks, Esc closes.
function OrderMenu({ order, orders, onOrder }) {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState(null); // the order just picked: shown checked a moment before the menu closes
  const box = useRef(null);
  const list = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    list.current?.querySelector('[aria-selected="true"]')?.focus();
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  const keys = (e) => {
    const opts = [...(list.current?.querySelectorAll('[role="option"]') ?? [])];
    const i = opts.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      opts[(i + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length]?.focus();
    } else if (e.key === 'Escape') {
      setOpen(false); box.current?.querySelector('.ol-order')?.focus();
    }
  };
  // A pick takes effect at once (the desk behind changes) while the menu confirms it: the check moves and the row
  // lights up, then the menu closes.
  const pick = (id) => {
    if (chosen) return;
    setChosen(id);
    const wait = matchMedia('(prefers-reduced-motion: reduce)').matches ? 120 : 320; // just past the check's pop (0.3s)
    // Let the check paint first: rebuilding the desk holds the page for a moment, and the confirmation should show
    // through it. The close is timed from after the rebuild, so the new desk and the check are seen together.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (id !== order.id) onOrder(id);
      requestAnimationFrame(() => setTimeout(() => { setOpen(false); setChosen(null); }, wait));
    }));
  };
  return (
    <div className="ol-menu" ref={box}>
      <button type="button" className="ol-order" id="par-order" aria-haspopup="listbox" aria-expanded={open}
        aria-label={`Order of authorship: ${order.label}. Change`} title="Change the order" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <ul className="ol-pop" role="listbox" aria-label="Order of authorship" ref={list} onKeyDown={keys}>
          {orders.map((o) => {
            const on = o.id === (chosen ?? order.id);
            return (
              <li key={o.id} role="option" aria-selected={on} tabIndex={on ? 0 : -1} className={`ol-opt${on ? ' on' : ''}${chosen === o.id ? ' picked' : ''}`}
                onClick={() => pick(o.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(o.id); } }}>
                <span className="ol-check" aria-hidden="true">{on ? '✓' : ''}</span>
                {o.order.map((g, i) => (
                  <span key={g} className="ol-step">
                    {i > 0 && <span className="ol-arrow" aria-hidden="true">→</span>}
                    <span className={`ol-book${i === o.order.length - 1 ? ' last' : ''}`} style={{ '--bc': GOSPELS[g].color }}>
                      <i className="ol-dot" aria-hidden="true" />{GOSPELS[g].name}
                    </span>
                  </span>
                ))}
                {o.note && <span className="ol-note">{o.note}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
