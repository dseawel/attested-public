// The audio reader's two sizes on a phone, and its verse buttons.
//
// Following along (the page scrolls with the voice) the player is a roomy glass card; scroll the text yourself and it
// shrinks to a slim capsule, so it covers less of what you're reading. Four seconds after you stop, when the
// follow-along picks up again, it grows back. The change is animated with a view transition where the browser has one.
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

const IGNORE = '.panel, .narrator, .os-sheet, .dlg, .ap-sheet, .pb-sheet';

export function usePlayerShape(box) {
  const [compact, setCompact] = useState(false);
  const now = useRef(false);
  const timer = useRef(0);
  const set = (v) => {
    if (now.current === v) return;
    now.current = v;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !calm) document.startViewTransition(() => flushSync(() => setCompact(v)));
    else setCompact(v);
  };
  const setRef = useRef(set);
  setRef.current = set;
  useEffect(() => {
    const mark = (e) => {
      if (e.target.closest?.(IGNORE)) return;
      setRef.current(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setRef.current(false), 4000);
    };
    addEventListener('wheel', mark, { passive: true });
    addEventListener('touchmove', mark, { passive: true });
    return () => { clearTimeout(timer.current); removeEventListener('wheel', mark); removeEventListener('touchmove', mark); };
  }, []);
  // Its height, for the sheets that open above it and the room left under the text.
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--nar-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => { ro.disconnect(); document.documentElement.style.removeProperty('--nar-h'); };
  }, [box]);
  // Back to following (a verse button, say): grow now.
  const follow = () => { clearTimeout(timer.current); setRef.current(false); };
  return [compact, follow];
}

export const PrevIcon = () => <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M6.5 5.5v13" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /><path d="M19 6.2v11.6a.8.8 0 0 1-1.2.7l-8.6-5.8a.8.8 0 0 1 0-1.4l8.6-5.8a.8.8 0 0 1 1.2.7z" fill="currentColor" /></svg>;
export const NextIcon = () => <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M17.5 5.5v13" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /><path d="M5 6.2v11.6a.8.8 0 0 0 1.2.7l8.6-5.8a.8.8 0 0 0 0-1.4L6.2 5.5A.8.8 0 0 0 5 6.2z" fill="currentColor" /></svg>;
// The player's sound wave, before the voice's name: moving while it reads, resting when paused (phones only).
// It sways at about the pace of speech, faster or slower with the playback speed.
export const Wave = ({ on, rate = 1 }) => <span className={`nar-wave${on ? ' on' : ''}`} style={{ '--wave-t': `${(1.9 / (rate || 1)).toFixed(2)}s` }} aria-hidden="true"><i /><i /><i /><i /></span>;
