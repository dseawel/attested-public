import { useRef } from 'react';
import { useScrolledPast, useSteadyHeader } from '../hooks/useScrolledPast.js';
import ShareButton from './ShareButton.jsx';
import { useInSheet } from './GpSheet.jsx';

// The frame for Gospel Parallels' "Go deeper" pages: the same sticky header as Choices across the Gospel
// (title, share, ×), so the way back stays in reach while you scroll.
export default function GpPage({ id, title, share, back, extra, children }) {
  const inSheet = !!useInSheet(); // in Parallels' sheet: nothing to share (the sheet's × and the dimmed desk are the way back)
  const stuck = useScrolledPast(40);
  const head = useRef(null);
  useSteadyHeader(head, stuck);
  return (
    <main id="main" className="books gp-sources">
      <header ref={head} className={`books-head${stuck ? ' stuck' : ''}`}>
        <div className="books-title"><h1 id={id}>{title}</h1></div>
        <div className="books-actions">
          {extra}
          {share && !inSheet && <ShareButton label={`Share “${title}”`} get={() => share} />}
          {back && <a className="close books-close" href={back.href} aria-label={`Close and return to ${back.label}`} title={`Back to ${back.label}`}>×</a>}
        </div>
      </header>
      <section className="threads gp-page-body" aria-labelledby={id}>{children}</section>
    </main>
  );
}
