import { useEffect, useRef, useState } from 'react';
import { EDITOR, MARK_TYPES, editor, useEditor } from '../lib/editor.js';
import { feedbackUrl } from '../lib/feedback.js';

const MAC = typeof navigator !== 'undefined' && /Mac/.test(navigator.platform);
const CLICK = MAC ? 'Cmd-click' : 'Ctrl-click';

// The Editor switch, left of the ? in Parallels' header. Preview only.
export function EditorSwitch() {
  const { on } = useEditor();
  if (!EDITOR) return null;
  return (
    <button type="button" className="ed-switch" role="switch" aria-checked={on} onClick={editor.toggle}
      title={`Mark words: ${CLICK} them in the books`}>
      <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <i className="lg-box ed-box" aria-hidden="true" />Editor<span className="ed-sw" aria-hidden="true"><i /></span>
    </button>
  );
}

// The selected words, outlined in lavender wherever they are (a style rule per word survives the books redrawing).
export function EditorMarks() {
  const { on, sel } = useEditor();
  if (!on || !sel.length) return null;
  const q = (s) => s.replace(/"/g, '\\"');
  // A pick's id can hold several words (an English phrase over two Greek words): outline each, in either language.
  const rule = sel.flatMap((w) => [...w.id.split(' ').map((k) => `.desk [data-k~="${q(k)}"]`), `.desk [data-ek="${q(w.id)}"]`]).join(',\n');
  return <style>{`${rule} { outline: 2px dashed var(--sel); outline-offset: 2px; border-radius: 3px; }`}</style>;
}

// The tray, floating at the bottom of the screen: what's selected and its type, the same for everyone. The main button
// opens the feedback form with it filled in, and its label names it, so nobody is surprised by the new tab; Copy instead copies it in the same short form (✎, the type, then each word with its key), ending in two blank lines for a note typed after it;
// copying or Clear empties the form, and Cmd-Z brings it back.
export function EditorTray({ where, titles = [], answers = {}, kings = false }) {
  const { on, sel } = useEditor();
  const [type, setType] = useState(null); // optional: none until chosen
  const [copied, setCopied] = useState(false);
  // Copy and Clear empty the form; Cmd-Z (Ctrl-Z on Windows) brings the last one back, while the form is empty.
  const last = useRef(null);
  const cur = useRef({ sel, type }); cur.current = { sel, type };
  useEffect(() => {
    if (!on) return undefined;
    const onKey = (e) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.key.toLowerCase() !== 'z' || !last.current || cur.current.sel.length) return;
      if (e.target.closest?.('input, textarea, [contenteditable="true"]')) return;
      e.preventDefault();
      editor.restore(last.current.sel); setType(last.current.type); setCopied(false); last.current = null;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [on]);
  if (!on) return null;
  const marks = () => {
    // The passage the words sit in (each word's own, from the heading above it), by number and title.
    // (the one passage all the words share, if there is one; else each word's first)
    const lists = sel.map((w) => w.pns ?? []).filter((l) => l.length);
    const shared = lists.length ? lists[0].filter((n) => lists.every((l) => l.includes(n))) : [];
    const pns = shared.length ? [shared[0]] : [...new Set(lists.map((l) => l[0]))];
    const passage = pns.map((n) => { const t = titles.find((x) => String(x.n) === String(n))?.title; return t ? `${t} (${n})` : `passage ${n}`; }).join(' + ');
    return marksText({ type, where, passage, words: sel });
  };
  const copy = async () => {
    const text = marks();
    try { await navigator.clipboard.writeText(text); } catch { window.prompt('Copy this:', text); }
    empty(); setCopied(true); setTimeout(() => setCopied(false), 2500);
  };
  // Copy and Clear both empty the form for the next; the emptied one is kept for undo.
  const empty = () => { last.current = { sel, type }; editor.unpick(); setType(null); };
  const clear = () => { empty(); setCopied(false); };
  return (
    <div className="ed-tray" role="region" aria-label="Mark words that look off">
      <div className="ed-row">
        <b className="ed-h">Which words look off?</b>
        <span className="ed-hint">{CLICK} words to add or remove them</span>
      </div>
      <div className="ed-chips">
        {sel.length ? sel.map((w) => (
          <span key={w.id} className="ed-chip">{w.label} · {w.word}
            <button type="button" aria-label={`Remove ${w.word}`} onClick={() => editor.drop(w.id)}>×</button>
          </span>
        )) : <span className="ed-hint">None yet. {CLICK} a word in any of the books.</span>}
        {sel.length > 1 && <button type="button" className="ed-link" onClick={editor.unpick}>Clear all</button>}
      </div>
      <div className="ed-row"><b className="ed-h">What should they be?</b><span className="ed-hint">Optional</span></div>
      <div className="ed-types" role="group" aria-label="What should they be? (optional)">
        {MARK_TYPES.map((t) => <button key={t} type="button" aria-pressed={t === type} className={t === type ? 'on' : undefined} onClick={() => setType(t === type ? null : t)}>{t === 'Copied' ? `Copied from another ${kings ? 'book' : 'Gospel'}` : t === 'Moved' ? 'Moved from elsewhere' : t}</button>)}
      </div>
      <div className="ed-row">
        {sel.length
          ? <a className="ed-btn primary" href={feedbackUrl({ ...answers, note: marks() })} target="_blank" rel="noopener">Send feedback (Google Form) ↗</a>
          : <button type="button" className="ed-btn primary" disabled>Send feedback (Google Form) ↗</button>}
        <button type="button" className="ed-btn" disabled={!sel.length} onClick={copy}>Copy instead</button>
        {copied && <span className="ed-hint">Copied. {MAC ? 'Cmd' : 'Ctrl'}-Z brings it back.</span>}
        <span className="ed-gap" />
        <button type="button" className="ed-btn" disabled={!sel.length} onClick={clear}>Clear</button>
        <button type="button" className="ed-btn" onClick={editor.toggle}>Close</button>
      </div>
    </div>
  );
}

// The shorthand: ✎, the type, the passage (number and title) and the order with who's writing, then each word, its verse and its exact key
// (gospel:chapter:verse:word index). docs/parallels-tuning.md says how a report is checked.
function marksText({ type, where, passage, words }) {
  return [`✎ ${[type, passage, where].filter(Boolean).join(' · ')}`, ...words.map((w) => `${w.label} ${w.word}${w.en && w.en !== w.word ? ` "${w.en}"` : ''} [${w.id}]`), '', '', ''].join('\n');
}
