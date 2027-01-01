import { wantShowcase } from '../lib/showcase.js';
import LayerBand from './LayerBand.jsx';
import TraditionBand from './TraditionBand.jsx';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { band, chunkWords, gloss } from '../lib/evidence.js';
import { pronounce } from '../lib/pronounce.js';
import { aboutUrl } from '../lib/reference.js';
import { choiceFor } from '../data/choices.js';
import Tooltip from './Tooltip.jsx';
import { useTooltip } from '../hooks/useTooltip.js';
import { partAt, partOfWord } from '../data/sources.js';

// The chapter text. In English mode each BSB phrase is hoverable (shows its Greek) and selectable;
// in Greek mode each Greek word is (shows its English). Selecting opens the evidence panel.
// Old Testament chapters (chapter.testament 'ot') read in Hebrew, right to left, and instead of scores carry
// traditions: { words: Map "verse:wordIndex" -> note, bands: [{ id, from, to }] } (data/traditions.js).
export default function Reader({ chapter, slug, lang, interlinear, selection, onSelect, onSelectOmitted, highlight, evidence, quotes, marks, layers, traditions, sources }) {
  // Sources layer (Old Testament): each verse, or each half of a divided verse, tinted by its source.
  const srcCls = (v, half) => {
    const s = sources?.verses.get(v.v);
    if (!s) return '';
    const x = sources.map(s[half] ?? s.a ?? s.b);
    return x ? ` srcbg src-${x === '?' ? 'q' : x}` : '';
  };
  // A chapter from one source only (all of Deuteronomy's D, Leviticus's P) gets a fainter tint: nothing to tell apart.
  const srcSolo = useMemo(() => {
    if (!sources) return false;
    const all = new Set();
    for (const s of sources.verses.values()) for (const x of [s.a, s.b, s.c]) if (x) { const m = sources.map(x); if (m !== '?') all.add(m); }
    return all.size === 1;
  }, [sources]);
  const halfOfChunk = (v, ci) => partAt(sources?.verses.get(v.v)?.split, ci);
  const halfOfWord = (v, gi) => partOfWord(v, sources?.verses.get(v.v)?.split, gi);
  const ot = chapter.testament === 'ot';
  const tip = useTooltip();

  // Old Testament quotations (data/quotations.json): "verse:greekIndex" -> quotation.
  const quoteAt = useMemo(() => {
    const m = new Map();
    for (const q of quotes ?? []) {
      for (const [v, ranges] of Object.entries(q.span ?? {})) {
        for (const [a, b] of ranges) for (let g = a; g <= b; g++) m.set(`${v}:${g}`, q);
      }
    }
    return m;
  }, [quotes]);

  // Scroll a highlighted verse range into view when the route asks for one.
  useEffect(() => {
    if (!highlight?.from) return;
    document.getElementById(`v${highlight.from}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [highlight?.from, highlight?.to, chapter.chapter]);

  // Group verses into paragraphs; a paragraph may open with a section heading.
  // Paragraph starts and section headings come with each chapter (from the Berean tables, public domain).
  const layout = chapter.layout ?? {};
  const paragraphs = [];
  let current = null;
  chapter.verses.forEach((v, vi) => {
    const l = layout[v.v] ?? {};
    // Later layers (switched on in the key): a dotted band where one starts, a line where one ends.
    const starts = layers?.filter((ly) => ly.startsAt === v.v || (ly.startsAt == null && vi === 0)) ?? [];
    const ends = layers?.filter((ly) => ly.endsAt != null && ly.endsAt === v.v - 1) ?? [];
    // OT: where a witness lacks verses, a band where they start and a line where they end.
    const bStarts = traditions?.bands.filter((b) => b.from === v.v) ?? [];
    const bEnds = traditions?.bands.filter((b) => b.to === v.v - 1) ?? [];
    if (!current || l.p || l.h || starts.length || ends.length || bStarts.length || bEnds.length) {
      current = { heading: l.h, verses: [], starts, ends, bStarts, bEnds };
      paragraphs.push(current);
    }
    current.verses.push([v, vi]);
  });

  const inRange = (n) => highlight?.from && n >= highlight.from && n <= (highlight.to ?? highlight.from);
  const greek = lang === 'gr';
  // A word (OT) where the traditions disagree: the same underline the NT gives divided readings.
  const noteAt = (v, gi) => traditions?.words.get(`${v.v}:${gi}`);
  const bandOf = (v, gi, c) => (ot ? (noteAt(v, gi) ? 'contested' : 'none') : band(c));
  // ◆ marks a word where the English takes a judgment call (see data/choices.js).
  const choice = (v, gi) => (slug ? choiceFor(v.words[gi], slug, chapter.chapter, v.v) : null);
  // A small ◆ after the word (which is also tinted purple; see .tcw in index.css).
  const mark = <sup className="tc" aria-label="translation choice" title="Translation choice: select the word to see it">◆</sup>;
  const cls = ['text', evidence ? 'shade-full' : 'shade-soft', greek && 'greek', greek && interlinear && 'interlinear']
    .filter(Boolean).join(' ');

  // One handler set for every selectable word, whatever the language.
  const wordProps = (vi, key, isOn, content) => ({
    tabIndex: 0,
    role: 'button',
    'aria-pressed': isOn,
    'data-vi': vi,
    [`data-${greek ? 'gi' : 'ci'}`]: key,
    onClick: () => { tip.hide(); onSelect(greek ? { vi, gi: key } : { vi, ci: key }); },
    onKeyDown: (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(greek ? { vi, gi: key } : { vi, ci: key }); }
    },
    onMouseEnter: (e) => tip.show(e.currentTarget, content),
    onMouseLeave: tip.hide,
  });

  // Each verse becomes a list of tokens (its number, then its phrases or words), each tagged with
  // the quotation it belongs to, so a quotation can be set off as its own block mid-paragraph.
  const verseTokens = (v, vi) => {
    const toks = [];
    if (v.omitted) {
      toks.push({ v: v.v, node: (
        <button key="om" type="button" lang="en" className={`omitted${selection?.omitted === v.v ? ' on' : ''}`} onClick={() => onSelectOmitted(v.v)}>
          [verse not in the BSB]
        </button>
      ) });
    } else if (greek) {
      v.words.forEach((w, gi) => {
        const on = selection?.vi === vi && selection?.gi === gi;
        toks.push({ v: v.v, q: quoteAt.get(`${v.v}:${gi}`), node: (
          <span key={gi} className={srcCls(v, halfOfWord(v, gi)) || undefined}>
            {gi > 0 && !v.words[gi - 1].g.endsWith('־') && ' '}
            <span className={`gk b-${bandOf(v, gi, w.c)}${on ? ' on' : ''}${choice(v, gi) ? ' tcw' : ''}`} {...wordProps(vi, gi, on, ot ? hebrewTip(w, noteAt(v, gi)) : greekTip(w))}>
              <span className="gk-g">{w.g}</span>{choice(v, gi) && mark}
              {interlinear && <span className="gk-e" lang="en">{gloss(w.e)}</span>}
            </span>
          </span>
        ) });
      });
    } else {
      v.chunks.forEach((c, ci) => {
        // A verse missing from the Hebrew (the BSB supplies it from other manuscripts): plain English, marked.
        if (c.nohe) {
          toks.push({ v: v.v, node: <span key={ci} className="ch nohe" title="Not in the Hebrew (Masoretic) text; the BSB includes it from other manuscripts">{c.t}</span> });
          return;
        }
        const on = selection?.vi === vi && selection?.ci === ci;
        const q = chunkWords(c).map((gi) => quoteAt.get(`${v.v}:${gi}`)).find(Boolean);
        toks.push({ v: v.v, q, node: (
          <span key={ci} className={srcCls(v, halfOfChunk(v, ci)) || undefined}>
            {ci > 0 && ' '}
            {c.pre}
            <span className={`ch${c.sup ? ' sup' : ''} b-${ot ? (chunkWords(c).some((gi) => noteAt(v, gi)) ? 'contested' : 'none') : band(v.words[c.m].c)}${on ? ' on' : ''}${chunkWords(c).some((gi) => choice(v, gi)) ? ' tcw' : ''}`} {...wordProps(vi, ci, on, ot ? englishHebrewTip(v, c, chunkWords(c).map((gi) => noteAt(v, gi)).find(Boolean)) : englishTip(v, c))}>
              {c.t}{chunkWords(c).some((gi) => choice(v, gi)) && mark}
            </span>
            {c.p}
            {c.sup && !v.chunks[ci + 1]?.sup && <br />}
          </span>
        ) });
      });
    }
    // Allusions, and quotations whose exact words aren't marked, get a small source tag at the verse's end.
    const loose = (quotes ?? []).filter((q) => q.v === v.v && !q.span);
    const last = toks[toks.length - 1]?.q;
    loose.forEach((q) => toks.push({ v: v.v, q: last, node: (
      <button key={q.id} type="button" lang="en" className={`q-chip${selection?.quote === q.id ? ' on' : ''}`}
        onClick={() => onSelect({ quote: q.id })} title={q.kind === 'quote' ? 'Quotes the Old Testament' : 'Echoes the Old Testament'}>
        {q.kind === 'quote' ? '' : 'cf. '}{q.refs[0]}{q.refs.length > 1 ? ' +' : ''}
      </button>
    ) }));
    toks.unshift({ v: v.v, q: toks[0]?.q, node: <span key="vn" className="vn" id={`v${v.v}`}>{v.v}</span> });
    // Parallels has this passage: dots for Mark, Matthew and Luke, filled where each has it.
    const par = marks?.get(v.v)?.[0];
    if (par) toks.unshift({ v: v.v, q: toks[0]?.q, node: (
      <a key="par" lang="en" className="par-mark" href={par.href} aria-label={par.label}
        onClick={() => wantShowcase(par.href.match(/\/g?p\/([^/#]+)/)?.[1] ?? par.href.match(/parallels-([^-#/]+)/)?.[1] ?? null)}
        onMouseEnter={(e) => tip.show(e.currentTarget, <ParTip par={par} />)} onMouseLeave={tip.hide}
        onFocus={(e) => tip.show(e.currentTarget, <ParTip par={par} />)} onBlur={tip.hide}>
        {['mk', 'mt', 'lk'].map((g) => <i key={g} className={`pd-${g}${par.has[g] ? ' on' : ''}`} />)}
      </a>
    ) });
    toks.push({ v: v.v, q: toks[toks.length - 1]?.q, node: <span key="sp">{' '}</span> });
    return toks;
  };

  // Group neighbouring tokens: by quotation (a block), then by verse (for highlights and narration).
  const runs = (toks) => {
    const out = [];
    for (const t of toks) {
      const r = out[out.length - 1];
      if (r && r.q === t.q) r.toks.push(t); else out.push({ q: t.q, toks: [t] });
    }
    return out;
  };
  const verses = (toks) => {
    const out = [];
    for (const t of toks) {
      const r = out[out.length - 1];
      if (r && r.v === t.v) r.nodes.push(t.node); else out.push({ v: t.v, nodes: [t.node] });
    }
    return out.map((r, i) => <span key={`${r.v}-${i}`} className={inRange(r.v) ? 'hl' : undefined} data-v={r.v}>{r.nodes}</span>);
  };
  const renderRun = (r, i) => {
    if (!r.q) return <span key={i}>{verses(r.toks)}</span>;
    const q = r.q;
    return (
      <span key={i} className={`qb${selection?.quote === q.id ? ' on' : ''}`}>
        <button type="button" lang="en" className="qb-src" onClick={() => onSelect({ quote: q.id })} aria-label={`${q.refs.join(' + ')}${q.lxx ? ' · Greek OT' : ''}: show the source of this quotation`}>
          {q.refs.join(' + ')}{q.lxx && <span className="qb-lxx"> · Greek OT</span>}
        </button>
        {verses(r.toks)}
      </span>
    );
  };

  return (
    <article className={`${cls}${ot && greek ? ' hebrew' : ''}${sources ? ' has-src' : ''}${srcSolo ? ' src-solo' : ''}`} lang={greek ? (ot ? 'he' : 'grc') : 'en'} dir={ot && greek ? 'rtl' : undefined}
      aria-label={`${chapter.book} chapter ${chapter.chapter}, ${greek ? (ot ? 'Hebrew' : 'Greek') : 'Berean Standard Bible'}`}>
      {paragraphs.map((p, pi) => (
        <section key={pi}>
          {p.ends?.map((ly) => <LayerBand key={`e-${ly.id}`} layer={ly} end />)}
          {p.bEnds?.map((b) => <TraditionBand key={`e-${b.id}-${b.to}`} band={b} end />)}
          {p.heading && <h2 className="sect" lang="en">{p.heading}</h2>}
          {p.starts?.map((ly) => <LayerBand key={ly.id} layer={ly} />)}
          {p.bStarts?.map((b) => <TraditionBand key={`${b.id}-${b.from}`} band={b} on={selection?.note === b.id} onSelect={() => onSelect({ note: b.id })} />)}
          <p>{runs(p.verses.flatMap(([v, vi]) => verseTokens(v, vi))).map(renderRun)}</p>
        </section>
      ))}
      {sources && <SourceRails dep={`${lang}${chapter.chapter}${interlinear}${sources.map('JE')}`} />}
      <Tooltip state={tip.state} />
    </article>
  );
}

// The Sources layer's margin: a thin line beside the lines each source covers, lettered where it begins,
// like the margin of a source-critical edition. Measured from the tinted text, so it follows any wrapping.
function SourceRails({ dep }) {
  const [rails, setRails] = useState([]);
  const me = useRef(null);
  useLayoutEffect(() => {
    const el = me.current?.parentElement; // the chapter's article (its ref isn't attached yet when this runs)
    if (!el) return undefined;
    const measure = () => {
      const base = el.getBoundingClientRect();
      const out = [];
      let cur = null;
      let last = null; // the source of the text just before, so a run a heading splits isn't lettered again
      for (const sp of el.querySelectorAll('.srcbg')) {
        const s = sp.className.match(/src-(JE|[A-Zq])\b/)?.[1];
        if (!s || s === 'q') { cur = null; last = null; continue; }
        const rects = [...sp.getClientRects()].filter((r) => r.height > 0);
        if (!rects.length) continue;
        const top = Math.min(...rects.map((r) => r.top)) - base.top;
        const bot = Math.max(...rects.map((r) => r.bottom)) - base.top;
        if (cur && cur.s === s && top <= cur.bot + 48) cur.bot = Math.max(cur.bot, bot);
        else { cur = { s, top, bot, cont: last === s }; out.push(cur); }
        last = s;
      }
      setRails((prev) => (JSON.stringify(prev) === JSON.stringify(out) ? prev : out));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [dep]);
  // Every line stands in one column, unless it overlaps another (where a verse divides between sources): then the
  // later one steps into a second column, nearer the text.
  const span = (r) => [r.top + 4, r.top + 4 + Math.max(8, r.bot - r.top - 8)];
  const hits = (a, b) => span(a)[0] < span(b)[1] && span(b)[0] < span(a)[1];
  const lanes = [];
  rails.forEach((r, i) => {
    const used = new Set(rails.slice(0, i).filter((o) => hits(o, r)).map((o) => lanes[rails.indexOf(o)]));
    let k = 0;
    while (used.has(k)) k += 1;
    lanes.push(Math.min(k, 1));
  });
  // A letter where each run begins, beside its line. Where the letter would land against the outer column's line,
  // it moves to the inner side of its own line instead; where two begin on the same line, the second sits just below.
  const labels = [];
  const crowded = (i, top) => lanes[i] === 1 && rails.some((o, j) => lanes[j] === 0 && span(o)[0] < top + 12 && span(o)[1] > top);
  return (
    <div ref={me} className="src-rails" aria-hidden="true">
      {rails.map((r, i) => {
        const top = r.top + 4;
        let dy = 0;
        while (labels.some((t) => Math.abs(t - (top + dy)) < 13)) dy += 13;
        labels.push(top + dy);
        return (
          <i key={i} className={`src-rail src-${r.s} lane-${lanes[i]}`} style={{ top, height: span(r)[1] - top }}>
            <a href={aboutUrl('dh')} tabIndex={-1} className={`src-l${crowded(i, top + dy) ? ' in' : ''}`} style={dy ? { marginTop: dy - 3 } : undefined}>{r.s}</a>
          </i>
        );
      })}
    </div>
  );
}

function englishTip(verse, chunk) {
  const ids = chunkWords(chunk).sort((a, b) => a - b);
  const score = verse.words[chunk.m].c;
  return (
    <>
      <div className="tip-g">{ids.map((i) => verse.words[i].g).join(' ')}</div>
      <div className="tip-m">{ids.map((i) => pronounce(verse.words[i].g)).join(' ')}</div>
      <div>Attestation <b>{score ?? '—'}</b>{score != null && ' / 100'}</div>
      <div className="tip-more">Select for manuscripts{verse.words[chunk.m].n ? ` (${verse.words[chunk.m].n})` : ''}</div>
    </>
  );
}

// OT tooltips: the Hebrew (right to left) and its English; at a disagreement, a pointer to the note.
function hebrewTip(word, note) {
  const e = gloss(word.e);
  return (
    <>
      <div className="tip-g" lang="he" dir="rtl">{word.g}</div>
      <div className="tip-e">{e === '·' ? '(not translated)' : e === '…' ? '(part of a phrase)' : `“${e}”`}</div>
      {note ? <div className="tip-more">The traditions disagree here · select</div> : <div className="tip-more">{word.s}</div>}
    </>
  );
}

function englishHebrewTip(verse, chunk, note) {
  const ids = chunkWords(chunk).sort((a, b) => a - b);
  return (
    <>
      <div className="tip-g" lang="he" dir="rtl">{ids.map((i) => verse.words[i].g).join(' ')}</div>
      <div className="tip-more">{note ? 'The traditions disagree here · select' : 'Select for the Hebrew'}</div>
    </>
  );
}

function greekTip(word) {
  const e = gloss(word.e);
  return (
    <>
      <div className="tip-m">{pronounce(word.g)}{word.l && <> · <span lang="grc">{word.l}</span></>}</div>
      <div className="tip-e">{e === '·' ? '(not translated)' : e === '…' ? '(part of a phrase)' : `“${e}”`}</div>
      <div>Attestation <b>{word.c ?? '—'}</b>{word.c != null && ' / 100'}</div>
      <div className="tip-more">Select for manuscripts{word.n ? ` (${word.n})` : ''}</div>
    </>
  );
}


// Hovering the Gospel Parallels dots: the passage, and where each Gospel tells it (lit) or doesn't (dim).
const GP_NAMES = { mk: 'Mark', mt: 'Matthew', lk: 'Luke' };
function ParTip({ par }) {
  return (
    <div className="ptip">
      <div className="ptip-t">{par.title}</div>
      {['mk', 'mt', 'lk'].map((g) => (
        <div key={g} className={`ptip-r${par.has[g] ? ' on' : ''}`}>
          <i className={`pd-${g}`} />
          <span>{par.has[g] ? `${GP_NAMES[g]} ${par.refs[g] ?? ''}`.trim() : `Not in ${GP_NAMES[g]}`}{g === par.self && <em> · you’re here</em>}</span>
        </div>
      ))}
      <div className="ptip-k">Select to compare them in Parallels</div>
    </div>
  );
}
