import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

// True once the page has scrolled more than `px` pixels; false again near the top.
// The gap between the two stops a shrinking header from flickering at the threshold.
// sticky: once past, it stays past until the reader scrolls back to the top themselves (wheel, touch, the scroll
// keys or the scrollbar), not when the page jumps to the top on its own (a new chapter). A page that settles too
// short to scroll can't be scrolled back up, so it lets go there.
export function useScrolledPast(px, back = Math.round(px / 3), { sticky = false } = {}) {
  const [past, setPast] = useState(() => scrollY > px);
  useEffect(() => {
    let byHand = 0; // when the reader last scrolled by hand
    // Already at the top (a new chapter put you there), a push upward has nothing to scroll: it unfolds directly.
    const up = () => { if (scrollY <= back) setPast(false); };
    const hand = (e) => { byHand = Date.now(); if (e?.deltaY < 0) up(); };
    let y0 = null;
    const touchStart = (e) => { y0 = e.touches[0]?.clientY ?? null; };
    const touch = (e) => { byHand = Date.now(); if (y0 != null && e.touches[0]?.clientY > y0 + 10) up(); }; // a pull down
    const keys = (e) => {
      if (!['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) return;
      byHand = Date.now();
      if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) up();
    };
    const bar = (e) => { if (e.target === document.documentElement) hand(); }; // a press on the page's own scrollbar
    const on = () => setPast((p) => {
      if (!p) return scrollY > px;
      if (scrollY > back) return true;
      return sticky ? Date.now() - byHand >= 500 : false;
    });
    // A page that has settled too short to scroll lets go (checked once it stops changing size: while a new chapter
    // loads, the page is briefly short).
    let settle = 0;
    const check = () => {
      clearTimeout(settle);
      settle = setTimeout(() => {
        if (scrollY <= back && document.documentElement.scrollHeight - innerHeight <= px) setPast(false);
      }, 600);
    };
    addEventListener('scroll', on, { passive: true });
    if (sticky) {
      addEventListener('wheel', hand, { passive: true });
      addEventListener('touchstart', touchStart, { passive: true });
      addEventListener('touchmove', touch, { passive: true });
      addEventListener('keydown', keys);
      addEventListener('pointerdown', bar);
    }
    // A new page that can't scroll (a short chapter) checks itself once it has laid out.
    const ro = sticky ? new ResizeObserver(check) : null;
    ro?.observe(document.body);
    return () => {
      clearTimeout(settle);
      removeEventListener('scroll', on);
      removeEventListener('wheel', hand); removeEventListener('touchstart', touchStart); removeEventListener('touchmove', touch); removeEventListener('keydown', keys); removeEventListener('pointerdown', bar);
      ro?.disconnect();
    };
  }, [px, back, sticky]);
  return past;
}

// True once `on` has been true: the header only fades back to full size after it has shrunk once.
export function useHasBeen(on) {
  const [was, setWas] = useState(on);
  useEffect(() => { if (on) setWas(true); }, [on]);
  return was;
}

// Publishes an element's height as a CSS variable on <html>, so things below it can sit under it.
export function usePublishHeight(ref, name) {
  // Watches the element the ref holds, attaching again only if it changes (it can appear after the first render,
  // once data loads). Written only when the height changes: a new value on the root restyles the whole page,
  // which on the Parallels scrolls (40,000 words) costs a noticeable moment.
  const on = useRef(null); // { el, ro }
  useEffect(() => {
    const el = ref.current;
    if (on.current?.el === el) return;
    on.current?.ro.disconnect();
    on.current = null;
    if (!el) return;
    const root = document.documentElement.style;
    const set = () => { const v = `${el.offsetHeight}px`; if (root.getPropertyValue(name) !== v) root.setProperty(name, v); };
    const ro = new ResizeObserver(set);
    ro.observe(el);
    set();
    on.current = { el, ro };
  });
  useEffect(() => () => { on.current?.ro.disconnect(); on.current = null; document.documentElement.style.removeProperty(name); }, [name]);
}

// A length published on the root (--top, --phead), read without making the browser restyle the page.
export const rootPx = (name) => parseFloat(document.documentElement.style.getPropertyValue(name)) || 0;

// A pinned header that shrinks would pull the page up by the height it loses; the browser then
// shifts the scroll position to compensate, which can flip the header straight back (a flicker
// at the threshold). So while it's compact, the header keeps that height as space below it:
// nothing under it moves, and the threshold stays put.
// The last full height measured for a header named by `key`, so one that mounts already folded (Parallels
// rebuilds its desk when you change who you're authoring) still holds the right space.
const lastFull = new Map();
export function useSteadyHeader(ref, compact, key = null) {
  const full = useRef(key ? lastFull.get(key) ?? 0 : 0);
  const base = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (base.current == null) base.current = parseFloat(getComputedStyle(el).marginBottom) || 0;
    const fit = () => {
      if (!compact) { full.current = el.offsetHeight; if (key) lastFull.set(key, full.current); el.style.marginBottom = ''; return; }
      el.style.marginBottom = `${Math.max(base.current, base.current + full.current - el.offsetHeight)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }); // every render: the header may mount after a loading state
  // Something left the full header while it was folded (an open More, closed on scroll): its full height,
  // and so the space held for it, is that much shorter.
  return useCallback((h) => { full.current = Math.max(0, full.current - h); }, []);
}
