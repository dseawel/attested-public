import { useEffect, useRef, useState } from 'react';
import { gpBsbUrl, gpFirstUrl, gpHistoryUrl, gpImproveUrl, gpQUrl, gpWhyUrl } from '../lib/reference.js';
import { SUGGEST_URL } from '../config.js';


// Gospel Parallels' ? menu, at the end of the setup line: pages that step back from the passage to the Gospels as a
// whole (Gospels only), the English translation, and where the passages and the tool come from.
export default function SourcesMenu({ route, kings = false }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); box.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  const here = route.profile ? 'profile' : route.q ? 'q' : route.first ? 'first' : route.why ? 'why' : route.improve ? 'improve' : route.thomas ? 'thomas' : route.history ? 'history' : route.bsb ? 'bsb' : null;
  // Section headings, then the rows under each; a row without a link is a note. Each tool explains itself on the
  // page, so there's no "how it works" here.
  const groups = [
    !kings && ['Go deeper', [
      { id: 'first', href: gpFirstUrl(), title: 'Which Gospel came first?', sub: 'The orders of authorship, and why scholars hold them' },
      { id: 'why', href: gpWhyUrl(), title: 'Why does copying matter?', sub: 'What this shows, what they left out, and why they changed the rest' },
      { id: 'q', href: gpQUrl(), title: 'What about Q?', sub: 'A lost source, or did Luke copy Matthew?' },
    ]],
    ['Where this comes from', [kings
      ? { id: 'kings', title: 'Found from the Hebrew', sub: 'Every verse of Chronicles was scored against Samuel–Kings by the words they share, rare words counting most; runs of matches became passages, named by the BSB’s headings and checked by hand. For a printed harmony, see William Day Crockett, A Harmony of the Books of Samuel, Kings, and Chronicles (1897).' }
      : { id: 'history', href: gpHistoryUrl(), title: 'Seeing the Gospels side by side', sub: 'From Tatian to Throckmorton: who noticed, how they laid it out, and further reading' }]],
    ['This translation', [{ id: 'bsb', href: gpBsbUrl(), title: 'Berean Standard Bible', sub: 'Modern, readable and free to share' }]],
    ['Where you come in', [{ id: 'improve', href: gpImproveUrl(), title: 'Help improve Parallels', sub: 'Who we’re looking for, how the matching works, and where it’s weak' }]],
  ].filter(Boolean);
  const link = (it, body) => (
    <a href={it.href} aria-current={here === it.id ? 'page' : undefined} onClick={() => setOpen(false)}>{body}</a>
  );
  return (
    <div className="src-menu" ref={box}>
      <button type="button" className={`src-btn help-btn${here ? ' on' : ''}`} aria-expanded={open} aria-controls="src-menu-list"
        aria-label="More about Parallels" title="More about Parallels" onClick={() => setOpen((o) => !o)}>
        <span className="q" aria-hidden="true">?</span>
      </button>
      {open && (
        <div id="src-menu-list" className="src-list">
          {/* The Gospels: what you're looking at, before the pages that go deeper (Kings & Chronicles say theirs below). */}
          {!kings && (
            <section className="src-intro" aria-label="Three Gospels, side by side">
              <b>Three Gospels, side by side</b>
              <p>Matthew, Mark and Luke tell many of the same stories, often in the same order and in the same words. Why they agree so closely is called the Synoptic Problem (<i>synoptic</i>: seen together). Parallels sets them side by side, passage by passage, following Burton Throckmorton’s <i>Gospel Parallels</i> (1949), and highlights the words one Gospel shares with another.</p>
            </section>
          )}
          {groups.map(([h, rows]) => (
            <section key={h} className="src-sec" aria-label={h}>
              <p className="src-h">{h}</p>
              <ul>
                {rows.map((it) => <li key={it.id}>{it.href ? link(it, <><b>{it.title}</b><span>{it.sub}</span></>) : <p className="src-note"><b>{it.title}</b><span>{it.sub}</span></p>}</li>)}
              </ul>
            </section>
          ))}
          {SUGGEST_URL && <a className="src-feedback" href={SUGGEST_URL} target="_blank" rel="noopener" onClick={() => setOpen(false)}>Send feedback ↗</a>}
        </div>
      )}
    </div>
  );
}
