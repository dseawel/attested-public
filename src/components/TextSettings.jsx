import { useLanguage } from '../lib/readingLanguage.js';
import { closeOnTapOutside } from '../lib/tapOutside.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMedia } from '../hooks/useMedia.js';
import { PHONE } from '../lib/phone.js';

// Aa: the reader's text size, font and line spacing, kept on this device. The size starts from the phone's own
// text size where the browser shares it (iOS: Settings › Display & Brightness › Text Size), then steps from there.
export const SIZES = [0.88, 0.94, 1, 1.12, 1.26];
const MID = 2;

let systemScale = null;
function phoneTextScale() {
  if (systemScale != null) return systemScale;
  systemScale = 1;
  try {
    const probe = document.createElement('span');
    probe.style.fontSize = '17px';
    probe.style.font = '-apple-system-body'; // ignored where unsupported, leaving 17px
    probe.style.position = 'absolute';
    probe.style.visibility = 'hidden';
    document.body.appendChild(probe);
    const px = parseFloat(getComputedStyle(probe).fontSize);
    probe.remove();
    if (px > 0) systemScale = Math.min(1.8, Math.max(0.8, px / 17));
  } catch { /* keep 1 */ }
  return systemScale;
}

// Line spacing: tight, normal (the default, no variable set) and loose. Each button is a picture of three lines at
// that spacing, so it needs no word; the word is its accessible name.
const LEADS = [{ id: 'snug', name: 'Tight', rl: '1.6', gap: 4 }, { id: 'roomy', name: 'Normal', gap: 6 }, { id: 'loose', name: 'Loose', rl: '2.15', gap: 8 }];
function Leading({ prefs, setPrefs, className }) {
  const cur = LEADS.some((l) => l.id === prefs.tlead) ? prefs.tlead : 'roomy';
  return (
    <div className={className} role="group" aria-label="Line spacing">
      {LEADS.map((l) => (
        <button key={l.id} type="button" aria-label={l.name} title={l.name} aria-pressed={cur === l.id} onClick={() => setPrefs({ tlead: l.id })}>
          <svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true">
            {[-1, 0, 1].map((k) => <path key={k} d={`M3 ${11 + k * l.gap}h${k === 1 ? 10 : 16}`} stroke="currentColor" strokeWidth="2" strokeLinecap="round" />)}
          </svg>
        </button>
      ))}
    </div>
  );
}

// Puts the settings on the page as CSS variables the reader's text uses (see .text in index.css).
export function useTextSettings(prefs) {
  useLayoutEffect(() => {
    const st = document.documentElement.style;
    const step = SIZES[prefs.tsize ?? MID] ?? 1;
    st.setProperty('--rs', String(+(phoneTextScale() * step).toFixed(3)));
    if (prefs.tfont === 'sans') st.setProperty('--rf', 'var(--sans)'); else st.removeProperty('--rf');
    const rl = LEADS.find((l) => l.id === prefs.tlead)?.rl;
    if (rl) st.setProperty('--rl', rl); else st.removeProperty('--rl');
  }, [prefs.tsize, prefs.tfont, prefs.tlead]);
}

// sizeOnly with steps/value/onSize: a size control of its own (Parallels' books), not the reader's setting.
// translation: a link to the BSB note (phones: shown beside the language). Computers show BSB in the tool bar instead.
export default function TextSettings({ prefs, setPrefs, sizeOnly = false, steps = null, value = null, onSize = null, ownDefault = 0, translation = null }) {
  const [open, setOpen] = useState(false);
  // Phones: closing slides the panel back up under the header it came from, then it goes.
  const [leaving, setLeaving] = useState(false);
  const shutRef = useRef(null);
  const wrap = useRef(null);
  const pop = useRef(null);
  const [at, setAt] = useState(null);
  const phone = useMedia(PHONE);
  const lang = useLanguage(); // the reader's languages, shown on top of the phone sheet
  useEffect(() => {
    if (!open) return undefined;
    // A tap outside only closes the panel; it doesn't also select the word under it. Scrolling leaves it open.
    const off = closeOnTapOutside((t) => wrap.current?.contains(t) || pop.current?.contains(t), () => shutRef.current());
    const esc = (e) => { if (e.key === 'Escape') shutRef.current(); };
    const scrolled = () => { if (!phone) setOpen(false); }; // the panel is pinned under the button: let it go when the page moves
    addEventListener('keydown', esc);
    addEventListener('scroll', scrolled, { passive: true });
    return () => { off(); removeEventListener('keydown', esc); removeEventListener('scroll', scrolled); };
  }, [open, phone]);
  const drag = useRef(null);
  const shut = () => {
    if (!phone) { setOpen(false); return; }
    setLeaving(true);
    setTimeout(() => { setOpen(false); setLeaving(false); }, 230);
  };
  shutRef.current = shut;
  const toggle = () => {
    const hdr = phone ? wrap.current?.closest('header') : null;
    if (hdr) {
      if (open) { shut(); return; }
      setAt({ top: Math.round(hdr.getBoundingClientRect().bottom) }); setOpen(true); return;
    }
    const r = wrap.current?.getBoundingClientRect();
    if (r) setAt({ top: r.bottom + 8, right: Math.max(12, innerWidth - r.right) });
    setOpen(!open);
  };
  const own = steps && onSize;
  const size = own ? value : prefs.tsize ?? MID;
  const count = own ? steps.length : SIZES.length;
  const setSize = (n) => (own ? onSize(n) : setPrefs({ tsize: n }));
  const changed = size !== MID || prefs.tfont === 'sans' || (prefs.tlead === 'snug' || prefs.tlead === 'loose');
  // Phones: reading in another language counts too, and Reset brings you back to English.
  const notEnglish = !!lang && lang.value !== 'en';
  const follows = phoneTextScale() !== 1;
  return (
    <span className="ts-wrap" ref={wrap}>
      <button type="button" className="pill ts-btn" aria-expanded={open} aria-haspopup="dialog" aria-label={sizeOnly ? 'Text size' : 'Text size and font'}
        title={sizeOnly ? 'Text size' : 'Text size and font'} onClick={toggle}>
        <span aria-hidden="true">Aa</span>
      </button>
      {open && phone && createPortal(
        // Phones: a panel that drops from under the header, where your thumb just tapped Aa. The controls you change
        // most come first, closest to it; it stays open while you try them on the text, until you close it.
        <div ref={pop} className={`ts-drop${leaving ? ' leaving' : ''}`} role="dialog" aria-label="Text settings" style={{ top: at?.top ?? 56 }}
          // Slide it up to close: it follows your finger, and the page under it doesn't scroll (touch-action: none).
          onTouchStart={(e) => { drag.current = e.touches[0].clientY; e.currentTarget.style.transition = 'none'; }}
          onTouchMove={(e) => { if (drag.current == null) return; const dy = Math.min(0, e.touches[0].clientY - drag.current); e.currentTarget.style.transform = `translateY(${dy}px)`; }}
          onTouchEnd={(e) => {
            const el = e.currentTarget;
            const dy = drag.current == null ? 0 : e.changedTouches[0].clientY - drag.current;
            drag.current = null;
            el.style.transition = 'transform 0.22s ease';
            if (dy < -50) { el.style.transform = 'translateY(-110%)'; setTimeout(() => setOpen(false), 200); }
            else el.style.transform = '';
          }}>
          <div className="tsd-row">
            <span className="tsd-lab">Text size</span>
            <div className="tsd-seg tsd-size">
              <button type="button" aria-label="Smaller text" disabled={size <= 0} onClick={() => setPrefs({ tsize: size - 1 })}><span style={{ fontSize: 15 }}>A</span></button>
              <button type="button" aria-label="Larger text" disabled={size >= SIZES.length - 1} onClick={() => setPrefs({ tsize: size + 1 })}><span style={{ fontSize: 24 }}>A</span></button>
            </div>
          </div>
          <div className="tsd-row"><span className="tsd-lab">Line spacing</span><Leading prefs={prefs} setPrefs={setPrefs} className="tsd-seg ts-lead" /></div>
          <div className="tsd-row">
            <span className="tsd-lab">Font</span>
            <div className="tsd-seg tsd-font" role="group" aria-label="Font">
              <button type="button" className="serif" aria-pressed={prefs.tfont !== 'sans'} onClick={() => setPrefs({ tfont: 'serif' })}>Serif</button>
              <button type="button" className="sans" aria-pressed={prefs.tfont === 'sans'} onClick={() => setPrefs({ tfont: 'sans' })}>Sans</button>
            </div>
          </div>
          {lang && <>
            <div className="tsd-row tsd-langrow">
              <span className="tsd-lab">Language</span>
              <span className="tsd-langr">
                {/* Reading the English: which translation it is, and why just one, a tap away. */}
                {translation && lang.value === 'en' && <a className="tsd-bsb" href={translation} onClick={shut} aria-label="The translation: the Berean Standard Bible. Why one translation?">BSB<span className="q-sm" aria-hidden="true">?</span></a>}
                <div className="tsd-seg tsd-lang" role="group" aria-label="Reading language">
                  {/* The original language's own name, with its English name in small type under it. */}
                  {lang.options.map((o) => <button key={o.id} type="button" aria-pressed={lang.value === o.id} onClick={() => lang.set(o.id)}><span lang={o.lang}>{o.label}</span>{o.lang && <small>{o.sub}</small>}</button>)}
                </div>
              </span>
            </div>
            {lang.under && (
              <label className="tsd-row tsd-under">
                <span className="tsd-lab">English under words</span>
                <input type="checkbox" role="switch" checked={!!lang.under.checked} onChange={(e) => lang.under.set(e.target.checked)} />
              </label>
            )}
          </>}
          {/* Reset: always in its place at the right, usable only once something has changed. */}
          <div className="tsd-reset-row">
            <button type="button" className="tsd-reset" disabled={!changed && !notEnglish} onClick={() => { setPrefs({ tsize: MID, tfont: 'serif', tlead: 'roomy' }); if (notEnglish) lang.set('en'); }}>Reset</button>
          </div>
          <div className="tsd-foot">
            <button type="button" className="tsd-grab" aria-label="Close text settings" onClick={shut}><i /></button>
          </div>
        </div>, document.body)}
      {open && !phone && createPortal(
        <div ref={pop} className="ts-pop" role="dialog" aria-label="Text settings" style={at ?? undefined}>
          <span>Size</span>
          <div className="ts-size">
            <button type="button" aria-label="Smaller text" disabled={size <= 0} onClick={() => setSize(size - 1)}><svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M4 10h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
            <span className="ts-dots" aria-label={`Size ${size + 1} of ${count}`} role="img">
              {Array.from({ length: count }, (_, i) => <i key={i} className={i <= size ? 'on' : undefined} />)}
            </span>
            <button type="button" aria-label="Larger text" disabled={size >= count - 1} onClick={() => setSize(size + 1)}><svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M4 10h12M10 4v12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
          </div>
          {!sizeOnly && (<>
          <span>Font</span>
          <div className="seg" role="group" aria-label="Font">
            <button type="button" className="serif" aria-pressed={prefs.tfont !== 'sans'} onClick={() => setPrefs({ tfont: 'serif' })}>Serif</button>
            <button type="button" className="sans" aria-pressed={prefs.tfont === 'sans'} onClick={() => setPrefs({ tfont: 'sans' })}>Sans</button>
          </div>
          <span>Lines</span>
          <Leading prefs={prefs} setPrefs={setPrefs} className="seg ts-lead" />
          </>)}
          {follows && <p className="ts-note">Sizes start from your phone’s text size.</p>}
          {/* Reset: a real button, always in its place at the right, usable once something has changed. */}
          <div className="ts-reset-row">
            {own
              ? <button type="button" className="ts-reset" disabled={value === ownDefault} onClick={() => onSize(ownDefault)}>Reset</button>
              : <button type="button" className="ts-reset" disabled={!changed} onClick={() => setPrefs({ tsize: MID, tfont: 'serif', tlead: 'roomy' })}>Reset</button>}
          </div>
        </div>, document.body,
      )}
    </span>
  );
}
