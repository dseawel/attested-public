import { wordUrl } from '../lib/reference.js';
import { openWithRendering } from './WordStudy.jsx';
import { useState } from 'react';
import ManuscriptLine from './ManuscriptLine.jsx';
import { msTip } from '../lib/greekTips.js';
import { useJson } from '../hooks/useData.js';
import { pronounce, SYSTEMS } from '../lib/pronounce.js';
import { choiceFor } from '../data/choices.js';
import { bookDate, DATES_SOURCE } from '../data/scholarship.js';
import { bookBySlug } from '../data/books.js';
import {
  BAND_COLOR, EDITION_GROUPS, STATUS, asMajuscule, band, editionSummary, statusFor, transliterate,
} from '../lib/evidence.js';

const CLASS_LABEL = {
  1: 'Manuscripts',
  2: 'Amulets and other fragments',
  3: 'Quotations in early writers',
};

// A Strong's number's page in the Bible Hub Greek lexicon (definition, uses, and audio).
const strongsUrl = (s) => { const n = String(s ?? '').replace(/\D/g, ''); return n ? `https://biblehub.com/greek/${Number(n)}.htm` : null; };

// Everything known about one Greek word: score, editions, and each witness's reading.
export default function WordEvidence({ id, nth, verse, word, meaning, catalog, place, pron = 'modern', setPron }) {
  const score = word.c;
  const b = band(score);
  const english = word.e === '-' || word.e === 'vvv' ? '(not translated)'
    : word.e === '. . .' ? '(part of the phrase)' : word.e.replace(/[[\]{}]/g, '');

  // Witnesses that cover this spot come first (oldest first); the rest fold away.
  const byDate = [...catalog.witnesses].sort((a, b) => a.mid - b.mid);
  const present = byDate.filter((w) => w.id in verse.wd);
  const covered = present.filter((w) => statusFor(word, w.id).st !== 'lacuna');
  const lost = present.filter((w) => statusFor(word, w.id).st === 'lacuna');

  // The manuscripts are the score's whole calculation, so they get the room: after the word, the verdict and one line
  // of printed editions (scholars' verdicts, not counted), a timeline of every copy that preserves this spot (each dot
  // sized by its weight in the score), then each copy's own line. The rest of what's known about the word is folded.
  const choice = place ? choiceFor(word, place.slug, place.chapter, verse.v) : null;
  return (
    <section className="gw" id={id}>
      {nth && <p className="gw-nth">Word {nth[0]} of {nth[1]}</p>}
      <div className="gl">
        <span className="g" lang="grc" data-tip={`${word.l ?? word.g} · BSB “${english}”`}>{word.g}</span>
        {meaning && <span className="gm" title="What the word means (STEPBible lexicon)">{meaning}</span>}
        <span className="score" style={{ color: b === 'likely' ? 'var(--ink)' : BAND_COLOR[b] }}>
          {score ?? '—'}{score != null && <small> / 100</small>}
        </span>
      </div>
      <p className="say-line">
        <span className="say" title="How to say it"><b>{pronounce(word.g, pron)}</b></span>
        {word.l && word.l !== word.g && <span className="from">from <span lang="grc">{word.l}</span></span>}
        {setPron && (
          <span className="say-sys" role="group" aria-label="Pronunciation">
            {SYSTEMS.map((s) => (
              <button key={s.id} type="button" aria-pressed={pron === s.id} title={s.about} onClick={() => setPron(s.id)}>{s.label}</button>
            ))}
          </span>
        )}
      </p>
      <Variation covered={covered} word={word} />
      {choice && <Choice choice={choice} />}
      <EditionChips ed={word.ed} />

      <div className="ev-ms">
        <h4 className="msgroup">The manuscripts <span>· the score comes from these {covered.length} cop{covered.length === 1 ? 'y' : 'ies'}</span></h4>
        {/* Of all the early copies of this book, which still have this spot: only they count. The rest are damaged
            here or don’t contain this part of the book. */}
        <MsTimeline covered={covered} others={byDate.filter((w) => !present.includes(w))} lost={lost} word={word} book={place?.slug} />
        {covered.length > 0 && !covered.some(isPapyrus) && (() => {
          const first = [...covered].sort((a, z) => a.lo - z.lo)[0];
          return <p className="no-pap">No papyrus survives for this spot. The evidence here starts with {first.name} ({first.sig}), {first.date}.</p>;
        })()}
        {[1, 2, 3].map((cls) => {
          const list = covered.filter((w) => w.cls === cls);
          if (!list.length) return null;
          return (
            <div key={cls}>
              {cls > 1 && <h5 className="msgroup2">{CLASS_LABEL[cls]} <span>· count half</span></h5>}
              <ul className="ms">
                {list.map((w) => <WitnessRow key={w.id} w={w} r={statusFor(word, w.id)} verse={verse} />)}
              </ul>
            </div>
          );
        })}
        {lost.length > 0 && (
          <p className="lostnote">Damaged or missing at this word: {lost.map((w) => w.sig).join(', ')}</p>
        )}
      </div>

      {/* The rest, at the bottom, open: if you've scrolled this far, you want the details. */}
      <div className="gw-more">
        <h4 className="msgroup">About this word</h4>
        <p className="meta">
          {transliterate(word.g)} · {strongsUrl(word.s)
            ? <a href={strongsUrl(word.s)} target="_blank" rel="noopener" title="Open this word in the Bible Hub Greek lexicon (new tab)">Strong’s {word.s} ↗</a>
            : <>Strong’s {word.s}</>} · <a href={wordUrl(word.s)} title="Every place this word appears, and how the BSB translates it">Word study</a>
        </p>
        <Translation word={word} english={english} />
      </div>
    </section>
  );
}

// A copy's weight in the score (About, "How the score works"): older is heavier, (600 − date) ÷ 400 kept between
// 0.25 and 1; amulets, fragments and quotations count half.
const weightOf = (w) => Math.min(1, Math.max(0.25, (600 - w.mid) / 400)) * (w.cls > 1 ? 0.5 : 1);

// Every copy that preserves this spot, on a line of years: where it sits is when it was copied, its size is how much
// it counts, its color what it reads. Tap a dot to go to that copy.
function MsTimeline({ covered, others = [], lost = [], word, book }) {
  if (!covered.length) return null;
  // When the book itself was written (Ehrman's dates), so you can see the gap between it and its earliest copies.
  const written = book ? bookDate(book) : null;
  const lo = Math.max(0, Math.floor((Math.min(...covered.map((w) => w.mid), written?.lo ?? Infinity) - 25) / 100) * 100);
  const hi = Math.max(lo + 200, Math.ceil((Math.max(...covered.map((w) => w.mid)) + 25) / 100) * 100);
  const at = (y) => (100 * (y - lo)) / (hi - lo);
  const short = (w) => w.sig.split(' ')[0]; // "B 03" -> "B", "𝔓75" stays
  const rows = []; // where each row's last label ends, in %
  const dots = [...covered].sort((a, z) => a.mid - z.mid).map((w) => {
    const x = at(w.mid);
    let row = 0;
    while ((rows[row] ?? -99) > x - 1.5) row++; // a dot and its label need room: crowded ones stack
    rows[row] = x + 5 + [...short(w)].length * 3.2;
    return { w, x, row, tone: STATUS[statusFor(word, w.id).st].tone };
  });
  const n = (t) => dots.filter((d) => d.tone === t).length;
  // The copies of the book without this verse (they don't contain this part of it): hollow, unlabeled, on
  // their own row along the top.
  const absent = others.filter((w) => w.mid >= lo && w.mid <= hi);
  const ticks = [];
  for (let y = lo; y <= hi; y += 100) ticks.push(y);
  const ROW = 20;
  return (
    <figure className="mt" aria-label="When each copy was made, and what it reads here">
      {/* The legend is the count, step by step: every early copy of the book, those that have this verse (the rest
          survive only elsewhere in the book), and of those, what each reads here. Its marks are the chart's. */}
      <figcaption className="mt-legend2">
        <p className="lg-all"><b>{dots.length + others.length + lost.length}</b> early copies of {bookBySlug(book)?.name ?? 'this book'}</p>
        <ul>
          {others.length > 0 && <li className="lg-gone"><i className="mk gone" /><b>{others.length}</b> {others.length === 1 ? 'doesn’t' : 'don’t'} contain this part of {bookBySlug(book)?.name ?? 'the book'}</li>}
          <li className="lg-verse"><i className="mk verse" /><b>{dots.length + lost.length}</b> have this verse
            <ul>
              <li><i className="mk agree" /><b>{n('agree')}</b> agree</li>
              {n('soft') > 0 && <li><i className="mk soft" /><b>{n('soft')}</b> have another form of it</li>}
              {n('differ') > 0 && <li><i className="mk differ" /><b>{n('differ')}</b> differ (another word, or none)</li>}
              {lost.length > 0 && <li><i className="mk lost" /><b>{lost.length}</b> damaged right here</li>}
            </ul>
          </li>
        </ul>
      </figcaption>
      <div className="mt-plot">
        <div className="mt-track" style={{ height: `${Math.max(1, rows.length) * ROW + 10 + (absent.length ? 18 : 0)}px` }}>
          {ticks.map((y) => <i key={y} className="mt-grid" style={{ left: `${at(y)}%` }} />)}
          {written && (
            <span className="mt-written" style={{ left: `${at(written.lo)}%`, width: `max(2px, ${at(written.hi) - at(written.lo)}%)` }}
              title={`${bookBySlug(book)?.name} was written ${written.label}, in Bart Ehrman’s dating (${DATES_SOURCE.source})`}>
              <span>{bookBySlug(book)?.name} written<br />{written.label.replace(' CE', '')}</span>
            </span>
          )}
          {absent.map((w) => (
            <i key={w.id} className="mt-gone" style={{ left: `${at(w.mid)}%` }} title={`${w.sig} ${w.name}, ${w.date}: doesn’t contain this part of the book`} />
          ))}
          {dots.map(({ w, x, row, tone }) => {
            const size = Math.round(7 + 7 * weightOf(w));
            return (
              <button key={w.id} type="button" className={`mt-dot ${tone}${isPapyrus(w) ? ' pap' : ''}`}
                style={{ left: `${x}%`, top: `${row * ROW + 14 + (absent.length ? 18 : 0)}px` }}
                title={`${w.sig} ${w.name}, ${w.date}: ${STATUS[statusFor(word, w.id).st].label}`} aria-label={`${w.name}, ${w.date}`}
                onClick={() => document.getElementById(`wr-${w.id}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })}>
                <i style={{ width: size, height: size }} /><span>{short(w)}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-axis">{ticks.map((y, i) => <span key={y} className={i === ticks.length - 1 ? 'end' : undefined} style={{ left: `${at(y)}%` }}>{y}{i === ticks.length - 1 ? ' CE' : ''}</span>)}</div>
      </div>
      <p className="mt-how">Each dot is one copy, placed at its date. Bigger dots are older and count more in the score. Tap one to see it.{written && <> The line is when {bookBySlug(book)?.name} was written, in Bart Ehrman’s dating.</>}</p>
    </figure>
  );
}

// A translator's choice (◆), kept in view: it says what the evidence can't.
function Choice({ choice }) {
  return (
    <div className="tr-choice">
      <span className="tr-tag">◆ Translation choice</span>
      <p className="tr-range">{choice.range}</p>
      <p className="tr-opts">Rendered as: {choice.options.map((o, i) => <span key={o}>{i > 0 && ' · '}<b>{o}</b></span>)}</p>
      <p className="tr-why">{choice.why}</p>
      <p className="tr-src">Sources: {choice.sources.join('; ')}</p>
    </div>
  );
}

// The papyri: the oldest surviving copies, mostly fragments.
const isPapyrus = (w) => /^Papyrus/.test(w.kind ?? '');

function WitnessRow({ w, r, verse }) {
  const s = STATUS[r.st];
  const tokens = verse.wd[w.id];
  const notes = verse.notes?.[w.id] ?? [];
  return (
    <li id={`wr-${w.id}`}>
      <div className="mh">
        <span className="mh-id">
          <b>{w.sig}</b>{' '}
          {isPapyrus(w) && <><span className="ptag" title="Copied on papyrus: among the oldest surviving copies">papyrus</span>{' '}</>}
          <WitnessName w={w} />{' '}
          <span className="d">{w.date}</span>
          {w.link && <> <a className="mh-img" href={w.link} target="_blank" rel="noopener" aria-label={`Images and transcription of ${w.name}`} title="Images and transcription (new tab)">
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7" /><circle cx="9" cy="10" r="1.6" fill="currentColor" /><path d="M5 17l4.5-4.5 3 3 3-3.5L19.5 17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>
          </a></>}
        </span>
        <span className={`st ${s.tone}`}>
          {s.label}
          {r.r && r.st !== 'same' && <> <GkWord text={asMajuscule(r.r)} /></>}
        </span>
      </div>
      {r.st === 'replaced' && r.r && <VariantMeaning reading={r.r} />}
      {tokens && <ManuscriptLine tokens={tokens} hit={r.t} missing={r.st === 'omit'} />}
      {tokens === null && <p className="note">This manuscript doesn’t contain this verse.</p>}
      {notes.map((n, i) => (
        <p className="note" key={i}>
          {n.add != null
            ? <>Extra words in this verse: <GkWords text={n.add} /></>
            : <>A later corrector changed {n.o ? <GkWords text={n.o} /> : '(nothing)'} to <GkWords text={n.c} /></>}
        </p>
      ))}
    </li>
  );
}

// The four printed editions, in their two traditions, with tap-to-explain.
function EditionChips({ ed }) {
  // One line, above the manuscripts: whether four printed Greek texts include the word. They don't count in the score;
  // they're scholars' verdicts on the same evidence. Tap one to say which it is.
  const [open, setOpen] = useState(null);
  const summary = editionSummary(ed);
  const all = EDITION_GROUPS.flatMap((g) => g.items);
  const info = all.find((x) => x.id === open);
  return (
    <div className="eds">
      <h4 className="msgroup">Printed editions <span>· not counted in the score</span></h4>
      <div className="ed-line">
        {EDITION_GROUPS.map((g, gi) => (
          <span className="ed-grp" key={g.key} title={g.label}>
            {gi > 0 && <i className="ed-sep" aria-hidden="true" />}
            {g.items.map((e) => (
              <button type="button" key={e.id} className={`ed ${ed[e.id] ? 'y' : 'n'}${open === e.id ? ' open' : ''}`}
                aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}>
                {ed[e.id] ? '✓' : '✗'} {e.short}
              </button>
            ))}
          </span>
        ))}
      </div>
      {summary && <p className="ed-sum">{summary}</p>}
      {info && <p className="ed-info"><b>{info.name}.</b> {info.about} {EDITION_GROUPS.find((g) => g.items.includes(info)).label}.</p>}
    </div>
  );
}

// Manuscript words with a hover tip for what each means.
function GkWords({ text }) {
  const lex = useJson('ms-words.json').data;
  return (
    <span lang="grc">
      {text.split(' ').map((t, i) => <span key={i}>{i > 0 && ' '}<span data-tip={msTip(lex, t)}>{t}</span></span>)}
    </span>
  );
}
function GkWord({ text }) {
  const lex = useJson('ms-words.json').data;
  return <span lang="grc" data-tip={msTip(lex, text)}>{text}</span>;
}

// What a manuscript's different word means: its dictionary form, the dictionary's gloss
// (STEPBible, Tyndale House), and how the BSB translates that same form elsewhere.
// Built by pipeline/variant_lexicon.py; about two thirds of readings are identified.
function VariantMeaning({ reading }) {
  const lex = useJson('variant-words.json');
  const hit = lex.data?.[reading];
  if (!hit) return null;
  const [lemma, english, gloss] = hit;
  const bsb = english && english.toLowerCase() !== gloss.toLowerCase() ? english : '';
  return (
    <p className="variant-meaning">
      Means <b>“{gloss || english}”</b>
      {' '}(<span lang="grc">{lemma}</span>{bsb && <>; elsewhere the BSB has “{bsb}”</>})
    </p>
  );
}

// How this word is put into English: the King James here, every way the BSB renders it across the
// New Testament, and, for words marked ◆, the choice a translator has to make.
function Translation({ word, english }) {
  const { data: renderings } = useJson('renderings.json');
  const n = String(Number(String(word.s ?? '').replace(/\D/g, '')) || '');
  const all = renderings?.[n] ?? [];
  const total = all.reduce((t, [, c]) => t + c, 0);
  return (
    <div className="tr">
      <dl className="tr-here">
        <dt>BSB here</dt><dd>{english}</dd>
        <dt>KJV (1611)</dt><dd>{word.k ?? <span className="tr-none">no matching word (the KJV follows a later Greek text)</span>}</dd>
      </dl>
      {all.length > 1 && (
        <p className="tr-else">
          <span className="tr-k">The BSB elsewhere ({total}×):</span>{' '}
          {all.slice(0, 6).map(([e, c]) => (
            <a key={e} className="tr-chip" href={wordUrl(word.s)} onClick={() => openWithRendering(e)}
              title={`Every place the BSB translates this word “${e}”`}>{e} <small>{c}</small></a>
          ))}
        </p>
      )}
    </div>
  );
}

// A manuscript's name (the picture icon beside it opens its images).
export function WitnessName({ w }) {
  return <span className="ms-name">{w.name}</span>;
}
// What kind of difference the manuscripts show here, so a spelling wobble doesn't read like a missing word.
function Variation({ covered, word }) {
  if (!covered.length) return null;
  const n = { spelling: 0, order: 0, form: 0, replaced: 0, omit: 0 };
  for (const w of covered) { const st = statusFor(word, w.id).st; if (st in n) n[st]++; }
  const parts = [];
  if (n.omit) parts.push(`${n.omit} leave${n.omit === 1 ? 's' : ''} it out`);
  if (n.replaced) parts.push(`${n.replaced} ha${n.replaced === 1 ? 's' : 've'} a different word`);
  if (n.form) parts.push(`${n.form} use${n.form === 1 ? 's' : ''} another form of it`);
  if (n.spelling) parts.push(`${n.spelling} spell${n.spelling === 1 ? 's' : ''} it differently`);
  if (n.order) parts.push(`${n.order} put${n.order === 1 ? 's' : ''} it in another order`);
  const kind = n.omit || n.replaced ? ['major', 'A different word, or none, in some copies'] : n.form ? ['form', 'Another form in some copies'] : n.spelling || n.order ? ['minor', 'Only spelling or word order differs'] : ['none', 'No variation'];
  return (
    <p className={`variation v-${kind[0]}`}>
      <b>{kind[1]}.</b>{' '}
      {parts.length ? <>Of the copies that preserve it, {parts.join(', ')}.</> : <>Every copy that preserves it has the same word.</>}
    </p>
  );
}
