import { useEffect, useMemo, useRef, useState } from 'react';
import { load } from '../hooks/useData.js';
import { refToUrl } from '../lib/reference.js';
import { useMedia } from '../hooks/useMedia.js';
import { PHONE } from '../lib/phone.js';
import { ABBR, NAME, refLabel, refHref, keyOf, keysIn, verseText, scenes } from '../lib/thomasMatch.js';

// A word's highlighter: one Gospel's color, or, where several share it, their colors stacked with a thin blended
// seam between each (as Parallels marks a word two sources share).
const ORDER = ['mk', 'mt', 'lk', 'jn'];
export function penStyle(srcs) {
  if (!srcs || srcs.length < 2) return srcs?.length ? { '--c': `var(--${srcs[0]})` } : undefined;
  const g = ORDER.filter((x) => srcs.includes(x));
  const band = 100 / g.length, seam = 5;
  const stops = g.map((x, i) => {
    const c = `light-dark(color-mix(in srgb, var(--${x}) 45%, transparent), var(--${x}))`;
    const a = i ? i * band + seam : 0, b = i < g.length - 1 ? (i + 1) * band - seam : 100;
    return `${c} ${a.toFixed(1)}% ${b.toFixed(1)}%`;
  });
  return { background: `linear-gradient(in oklch to bottom, ${stops.join(', ')})` };
}

// Text with the shared words marked, each in its Gospel's highlighter. `shared` is a Set of words, or a Map from
// each word to the Gospels (mk, mt, lk, jn) that share it. Tapping one picks it: the same word lights up everywhere.
// A word linked by meaning (thomas-links.json) is marked with the Gospel's wavy underline, as Parallels marks a
// reworded word; both words of a link share one id (shared.alias), so picking either lights up both.
export function Marked({ text, shared, pick, onPick }) {
  const parts = text.split(/([A-Za-z’']+)/);
  return parts.map((p, i) => {
    const w = i % 2 ? keyOf(p) : null;
    if (!w || !shared.has(w)) return p;
    const k = shared.alias?.get(w) ?? w;
    const srcs = shared instanceof Map ? shared.get(w) : null;
    const part = shared.part?.has(w) ? ' part' : '';
    // A close-in-meaning word: no highlighter, just the wavy line in its (first) Gospel's color.
    const style = part ? (srcs?.length ? { '--c': `var(--${ORDER.find((x) => srcs.includes(x))})` } : undefined) : penStyle(srcs);
    const many = srcs && srcs.length > 1 && !part ? ' many' : '';
    const title = part ? 'Close in meaning' : shared.greek?.has(w) ? 'The same Greek word' : undefined;
    if (!onPick) return <mark key={i} className={`th-shared${many}${part}`} style={style} title={title}>{p}</mark>;
    return (
      <mark key={i} className={`th-shared tap${many}${part}${pick === k ? ' on' : ''}`} style={style} title={title} role="button" tabIndex={0} aria-pressed={pick === k}
        onClick={() => onPick(pick === k ? null : k)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(pick === k ? null : k); } }}>{p}</mark>
    );
  });
}

// Words linked by meaning or by the same Greek word, from scripts/thomas-links.py: { saying: { "mark 4:3-9": [[thomas, gospel, kind]] } }.
let linksFile = null;
const useLinks = () => {
  const [links, setLinks] = useState(linksFile);
  useEffect(() => { if (!linksFile) load('thomas-links.json').then((d) => { linksFile = d; setLinks(d); }, () => {}); }, []);
  return links;
};
const keep = (from, to) => { to.alias = from.alias; to.part = from.part; to.greek = from.greek; return to; };

// Several passages' English, loaded when wanted.
function usePassages(refs, on) {
  const [texts, setTexts] = useState(null);
  const key = refs.map((r) => r.join()).join('|');
  useEffect(() => {
    if (!on || !refs.length) return undefined;
    let live = true;
    setTexts(null);
    Promise.all(refs.map(([b, c, v1, v2]) => load(`${b}-${String(c).padStart(2, '0')}.json`)
      .then((d) => d.verses.filter((v) => v.v >= v1 && v.v <= v2).map((v) => ({ v: v.v, t: verseText(v) })), () => [])))
      .then((t) => live && setTexts(t));
    return () => { live = false; };
  }, [key, on]); // eslint-disable-line react-hooks/exhaustive-deps
  return texts;
}

// Which Gospels a saying turns up in, as the reader's Parallels bars: one filled bar for each, none for the rest.
export function GospelBars({ par }) {
  const has = new Set(par.map((r) => r[0]));
  const gs = ['mark', 'matthew', 'luke', 'john'].filter((g) => has.has(g));
  return <span className="gm-bars" aria-hidden="true">{gs.map((g) => <i key={g} className={`g-${ABBR[g]}${has.has(g) ? ' on' : ''}`} title={NAME[g]} />)}</span>;
}

// A saying beside the Gospels: each scene where they tell something like it, every Gospel's wording in that scene
// stacked, the words it shares with the saying marked on both sides (onShared hands those to the saying).
// In a Gospel's own card, its shared words wear only its own color.
const only = (m, g) => keep(m, new Map([...m].filter(([, srcs]) => srcs.includes(g)).map(([k]) => [k, [g]])));

export function GospelMatch({ par, index, saying, sayingText, onShared, pick, onPick }) {
  const phone = useMedia(PHONE);
  const links = useLinks();
  const groups = useMemo(() => scenes(par, index), [par, index]);
  const first = useMemo(() => groups.reduce((a, g) => (g.refs.length > a.refs.length ? g : a), groups[0]), [groups]);
  const [chosen, setChosen] = useState(null);
  const scene = chosen ?? first;
  const texts = usePassages(scene.refs, true);
  const box = useRef(null);
  useEffect(() => { onPick?.(null); }, [scene]); // eslint-disable-line react-hooks/exhaustive-deps
  // The saying stays on top and in view: the page brings the saying up under the header, and the cards shrink to
  // fill what's left of the screen (stacked on phones, side by side on wider screens), each scrolling inside.
  const fit = () => {
    const gm = box.current;
    const sec = gm?.closest('.lib-saying');
    if (!gm || !sec) return;
    const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 0;
    const bodies = [...gm.querySelectorAll('.gm-body')];
    if (!bodies.length) return;
    const stacked = getComputedStyle(gm.querySelector('.gm-cards')).gridTemplateColumns.split(' ').length === 1;
    const hs = bodies.map((b) => b.offsetHeight);
    const other = gm.offsetHeight - (stacked ? hs.reduce((x, y) => x + y, 0) : Math.max(...hs));
    const saying = gm.getBoundingClientRect().top - sec.getBoundingClientRect().top;
    const avail = innerHeight - top - 10 - saying - other - 14;
    const per = stacked ? avail / bodies.length : avail;
    gm.style.setProperty('--gmh', `${Math.max(stacked ? 72 : 140, Math.floor(per))}px`);
  };
  const keep = () => {
    const sec = box.current?.closest('.lib-saying');
    if (!sec) return;
    const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 0;
    const y = sec.getBoundingClientRect().top - top - 6;
    if (Math.abs(y) > 4) scrollTo({ top: scrollY + y, behavior: 'smooth' });
  };
  useEffect(() => {
    fit();
    const t = setTimeout(keep, 80);
    addEventListener('resize', fit);
    return () => { clearTimeout(t); removeEventListener('resize', fit); };
  }, [texts, scene]); // eslint-disable-line react-hooks/exhaustive-deps
  // A word picked: the saying comes back into view, and each card scrolls (inside itself) to the word.
  useEffect(() => {
    if (!pick) return;
    keep();
    box.current?.querySelectorAll('.gm-body').forEach((body) => {
      const m = body.querySelector('mark.on');
      if (m) body.scrollTo({ top: Math.max(0, m.offsetTop - body.clientHeight / 3), behavior: 'smooth' });
    });
  }, [pick, texts]); // eslint-disable-line react-hooks/exhaustive-deps
  // Each shared word, and which Gospels in this scene have it.
  const shared = useMemo(() => {
    const m = new Map();
    m.alias = new Map(); m.part = new Set(); m.greek = new Set();
    const exact = new Set();
    if (!texts) return m;
    const a = keysIn(sayingText);
    scene.refs.forEach((r, i) => {
      const g = ABBR[r[0]];
      for (const k of keysIn(texts[i].map((x) => x.t).join(' '))) {
        if (!a.has(k)) continue;
        const list = m.get(k) ?? [];
        if (!list.includes(g)) list.push(g);
        m.set(k, list);
        exact.add(k);
      }
      // Links: the Thomas word and the Gospel word both marked, in this Gospel's color, under one id.
      for (const [tk, gk, kind] of links?.[saying]?.[`${r[0]} ${r[1]}:${r[2]}-${r[3]}`] ?? []) {
        for (const w of [tk, gk]) {
          const list = m.get(w) ?? [];
          if (!list.includes(g)) list.push(g);
          m.set(w, list);
          m.alias.set(w, tk);
          if (!exact.has(w)) (kind === 'p' ? m.part : m.greek).add(w);
        }
      }
    });
    return m;
  }, [texts, sayingText, scene, links, saying]);
  useEffect(() => { onShared?.(shared); }, [shared]); // eslint-disable-line react-hooks/exhaustive-deps
  const passage = [...(scene.shared ?? [])][0];
  return (
    <div className="gm" ref={box}>
      {groups.length > 1 && (
        <div className="gm-scenes" role="group" aria-label="Where the Gospels have it">
          {groups.map((g) => (
            <button key={g.refs[0].join()} type="button" aria-pressed={g === scene} onClick={() => setChosen(g)}>
              <GospelBars par={g.refs} /> {refLabel(g.refs[0])}{g.refs.length > 1 ? ` +${g.refs.length - 1}` : ''}
            </button>
          ))}
        </div>
      )}
      <div className="gm-cards" style={{ '--n': scene.refs.length }}>
        {scene.refs.map((r, i) => (
          <article key={r.join()} className={`gm-card g-${ABBR[r[0]]}`}>
            <a href={refHref(r)} title="Read it where it sits">{refLabel(r)}</a>
            <div className="gm-body"><p>{texts ? texts[i].map((x) => <span key={x.v}><Marked text={x.t} shared={only(shared, ABBR[r[0]])} pick={pick} onPick={onPick} /> </span>) : '…'}</p></div>
          </article>
        ))}
      </div>
      {/* Phones: the marks speak for themselves, and Parallels isn't on phones. */}
      {!phone && <p className="gm-foot">
        {groups.length > 1 ? `${groups.length} places in the Gospels. ` : ''}Words they share with the saying are marked; tap one to find it in each. The Gospels in the BSB.
        {passage != null && <> <a href={refToUrl({ tool: 'parallels', passage })}>See the scene in Parallels →</a></>}
      </p>}
    </div>
  );
}
