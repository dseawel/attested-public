import { sayHebrew } from '../lib/hebrew.js';
import { useEffect } from 'react';
import { useSwipeDown } from './EvidencePanel.jsx';
import { chunkWords, gloss } from '../lib/evidence.js';
import { READING_COLOR, traditionById } from '../data/traditions.js';
import { verseLabel } from '../data/books.js';
import { useJson } from '../hooks/useData.js';
import { wordUrl } from '../lib/reference.js';

// The evidence panel for an Old Testament chapter: the same panel as the NT's, holding a word's Hebrew
// and, where the ancient traditions disagree, the note: who reads what, and when, and what scholars say.
export default function TraditionsPanel({ book, chapter, selection, open, onClose, traditions }) {
  const sheet = useSwipeDown(onClose);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [onClose]);

  // A short dictionary meaning for each Hebrew word (STEPBible, after the abridged BDB), loaded once a word is chosen.
  const lexicon = useJson(selection?.vi != null ? 'lexicon-he.json' : null).data;
  let title = null;
  let note = selection?.note ? traditionById(selection.note) : null;
  let words = null;
  if (!note && selection?.vi != null) {
    const v = chapter.verses[selection.vi];
    const ids = selection.gi != null ? [selection.gi] : chunkWords(v.chunks[selection.ci]).sort((a, b) => a - b);
    words = ids.map((i) => v.words[i]);
    note = ids.map((i) => traditions.words.get(`${v.v}:${i}`)).find(Boolean) ?? null;
    title = { ref: verseLabel(book, chapter.chapter, v.v), he: words.map((w) => w.g).join(' '),
      en: selection.gi != null ? gloss(words[0].e) : v.chunks[selection.ci].t };
  }

  return (
    <aside className={`panel${open ? ' open' : ''}`} aria-label="Where the traditions disagree" ref={sheet.ref}>
      <div className="panel-head" {...sheet.handlers}>
        <span className="grab" aria-hidden="true" />
        <div className="panel-title">
          {title ? (
            <>
              {/* The Hebrew itself is the body's first line, so the header gives the place and the BSB's English. */}
              <span className="ref">{title.ref} · BSB</span>
              <span className="eng">“{title.en}”</span>
            </>
          ) : <span className="ref">{note ? `${book.name} ${chapter.chapter}` : 'Evidence'}</span>}
        </div>
        <button type="button" className="close" aria-label="Close panel" onClick={onClose}><svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
      </div>
      <div className="panel-body" aria-live="polite">
        {note ? <Note note={note} /> : words ? <Words words={words} lexicon={lexicon} /> : (
          <p className="hint">Select any word for its Hebrew. Underlined words are where the ancient traditions disagree.</p>
        )}
      </div>
    </aside>
  );
}

// Each word: the Hebrew, the BSB's English for it here, and the dictionary's meaning, which isn't always the same.
function Words({ words, lexicon }) {
  return (
    <>
      <ul className="tr-words">
        {words.map((w, i) => {
          const meaning = lexicon?.[String(w.s ?? '').replace(/\D/g, '').replace(/^0+/, '')];
          return (
            // The Hebrew big, how to say it beside it; then the BSB's English here, the dictionary meaning and the study.
            <li key={i}>
              <div className="tr-top"><span lang="he" dir="rtl">{w.g}</span><b className="tr-say" title="How to say it (modern Hebrew, approximate)">{sayHebrew(w.g)}</b></div>
              <div className="tr-sub">
                <span className="tr-gl">{w.e === '-' ? '(not translated)' : gloss(w.e) === '…' ? '(part of the phrase)' : `“${gloss(w.e)}”`}</span>
                {meaning && <span className="tr-mean"> · means <b title="A short dictionary meaning (STEPBible lexicon, after BDB)">{meaning}</b></span>}
                {/^H\d/.test(w.s ?? '') ? <a className="tr-s" href={wordUrl(w.s)} title="Every place this word appears, and how the BSB translates it">Word study</a> : <span className="tr-s">{w.s}</span>}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="hint">Attested hasn’t noted a disagreement among the Hebrew, the Greek and the Dead Sea Scrolls at this word.</p>
    </>
  );
}

function Note({ note }) {
  const years = note.witnesses.map((w) => w.year);
  const lo = Math.min(-300, ...years), hi = Math.max(1100, ...years);
  const x = (y) => `${(((y - lo) / (hi - lo)) * 100).toFixed(1)}%`;
  return (
    <div className="tr-note">
      <p className="tr-kicker">Where the traditions disagree</p>
      <h3 className="tr-h">{note.title}</h3>
      <p>{note.lede}</p>
      <ul className="tr-wits">
        {note.witnesses.map((w) => (
          <li key={w.name}>
            <i className="tr-dot" style={{ background: READING_COLOR[w.reads] }} aria-hidden="true" />
            <div>
              <div className="tr-wh"><b>{w.name}</b><span>{w.date}</span></div>
              <div className="tr-ms">{w.ms}</div>
              {note.readings
                ? <div className="tr-read">“{note.readings[w.reads]}” <span>{w.feet}</span></div>
                : <div className="tr-read tr-plain">{w.reads === 'short' ? 'The shorter story' : 'The longer story'}{w.note && <span> · {w.note}</span>}</div>}
            </div>
          </li>
        ))}
      </ul>
      <div className="tr-line" aria-hidden="true">
        <span className="tr-axis" />
        {note.witnesses.map((w) => <i key={w.name} style={{ left: x(w.year), background: READING_COLOR[w.reads] }} />)}
        <span className="tr-y" style={{ left: 0 }}>{-lo} BCE</span>
        <span className="tr-y" style={{ left: x(0) }}>1 CE</span>
        <span className="tr-y" style={{ right: 0 }}>{hi} CE</span>
      </div>
      <h4>What scholars say</h4>
      {note.says.map((p) => <p key={p.slice(0, 20)}>{p}</p>)}
      <p className="tr-bsb">{note.bsb}</p>
    </div>
  );
}
