import { useCallback, useEffect, useState } from 'react';
import { PATH_MODE, hashToRef, locationToRef, refToPath, refToUrl } from '../lib/reference.js';
import { bookBySlug } from '../data/books.js';

const DEFAULT = { tool: 'text', book: bookBySlug('mark'), chapter: 1, from: null, to: null };

// The URL is the single source of truth for "where am I" (see lib/reference.js for its forms).
// We also remember the last place in each tool, so the tabs return you there.
const last = { text: DEFAULT, parallels: { tool: 'parallels', passage: null, writer: null } };

// ...and keep them between visits, so the Text tab still opens on your chapter after a reload.
const SAVED = 'attested:last';
let lastVerse = null; // { slug, chapter, v }: the verse at the top of the screen when you last read
try {
  const s = JSON.parse(localStorage.getItem(SAVED) || 'null');
  const book = s?.text && bookBySlug(s.text.book);
  if (book) last.text = { tool: 'text', book, chapter: Math.min(Math.max(1, s.text.chapter | 0), book.chapters), from: null, to: null };
  if (book && s.text.v > 1) lastVerse = { slug: book.slug, chapter: last.text.chapter, v: s.text.v | 0 };
  if (s?.parallels) last.parallels = { tool: 'parallels', passage: s.parallels.passage ?? null, writer: s.parallels.writer ?? null };
} catch { /* storage unavailable: start fresh */ }
function save() {
  try {
    localStorage.setItem(SAVED, JSON.stringify({
      text: { book: last.text.book?.slug, chapter: last.text.chapter,
        v: lastVerse && lastVerse.slug === last.text.book?.slug && lastVerse.chapter === last.text.chapter ? lastVerse.v : null },
      parallels: { passage: last.parallels.passage, writer: last.parallels.writer },
    }));
  } catch { /* ignore */ }
}

let cameFromApp = false; // was the explainer opened from a page in this session?
const NAV = 'attested:navigate';

// Old links (#mark-1, #parallels-11-luke, #about-bsb) still work on the new paths.
if (PATH_MODE && location.hash && location.hash !== '#mark-1' && (location.pathname === '/' || location.pathname === '/index.html')) {
  const old = hashToRef(location.hash);
  if (old) history.replaceState(null, '', refToPath(old));
}

let lastPage = null; // the last page that isn't a dialog

// Phones are a reader only: a Parallels address opens the reader, with a note.
export const PHONE_QUERY = '(max-width: 760px)';
const isPhone = () => typeof matchMedia === 'function' && matchMedia(PHONE_QUERY).matches;
// The reader notes the verse at the top of the screen as you read, so a return visit opens there.
export function noteVerse(slug, chapter, v) {
  if (!v || (lastVerse && lastVerse.slug === slug && lastVerse.chapter === chapter && lastVerse.v === v)) return;
  lastVerse = { slug, chapter, v: Number(v) };
  save();
}

// Opening the app with no address (or the home screen app's old start address, #mark-1): back where you were reading.
const atHome = () => (PATH_MODE ? ['/', '/index.html'].includes(location.pathname) : true) && (!location.hash || location.hash === '#mark-1');
let first = true;

function readPlace() {
  if (first) {
    first = false;
    if (atHome() && (last.text !== DEFAULT || location.hash)) {
      const v = lastVerse && lastVerse.slug === last.text.book.slug && lastVerse.chapter === last.text.chapter ? lastVerse.v : null;
      try { history.replaceState(history.state, '', refToUrl(last.text)); } catch { /* a sandboxed frame may refuse */ }
      return { ...last.text, resume: v };
    }
  }
  const r = locationToRef() ?? DEFAULT; // no address: the home page is Mark 1
  if (isPhone() && !r.about) {
    if (r.tool === 'parallels' || r.profile || r.q || r.first || r.why || r.improve || r.thomas || r.history || r.bsb) {
      return { ...last.text, from: null, to: null, notice: 'parallels', noticePassage: r.passage ?? null, noticeWriter: r.writer ?? null };
    }
  }
  if (!r.about) cameFromApp = true;
  if (r.about) {
    // It opens over the page you were on.
    const base = lastPage ?? { ...last.text, from: null, to: null };
    return { ...base, ...r };
  }
  // So do a writer's profile and the Q page; each replaces the other rather than stacking on it.
  if (r.profile || r.q || r.first || r.why || r.improve || r.thomas || r.history || r.bsb) return { ...last.parallels, profile: undefined, q: undefined, first: undefined, why: undefined, improve: undefined, thomas: undefined, history: undefined, bsb: undefined, ...r };
  if (r.word) return { ...last.text, from: null, to: null, ...r }; // a word study keeps your place
  if (r.tool === 'parallels') { delete r.q; delete r.profile; delete r.first; delete r.why; delete r.improve; delete r.thomas; delete r.history; delete r.bsb; delete r.choices; }
  last[r.tool] = r;
  save();
  return r;
}
function read() {
  const out = readPlace();
  if (!out.about) lastPage = out;
  return out;
}

export const lastPlace = (tool) => last[tool];

// Change the address without adding a history step (reading on through the Parallels scrolls).
export function replaceRoute(ref) {
  const url = refToUrl(ref);
  if (PATH_MODE) { history.replaceState(null, '', url); dispatchEvent(new Event(NAV)); }
  else location.replace(`${location.pathname}${location.search}${url.startsWith('#') ? url : `#${url}`}`);
}

function navigate(url) {
  if (PATH_MODE) {
    history.pushState(null, '', url);
    dispatchEvent(new Event(NAV));
  } else {
    location.hash = url;
  }
}

// Closing the explainer: step back if we came from a page, else go to the last place.
export function closeExplainer(tool) {
  if (cameFromApp && history.length > 1) history.back();
  else navigate(refToUrl(last[tool] ?? last.text));
}

// With real paths, plain <a href="/mark/2"> links are handled here without reloading the page.
if (PATH_MODE) {
  addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href]');
    if (!a || a.target || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !locationLike(url)) return;
    e.preventDefault();
    if (url.pathname + url.hash !== location.pathname + location.hash) navigate(url.pathname + url.hash);
  });
}
function locationLike(url) {
  return /^\/(how-it-works|p|gp|word)(\/|$)|^\/[a-z0-9-]+\/\d+/.test(url.pathname);
}

export function useHashRoute() {
  const [route, setRoute] = useState(read);

  useEffect(() => {
    const onChange = () => setRoute(read());
    const events = PATH_MODE ? ['popstate', NAV, 'hashchange'] : ['hashchange'];
    events.forEach((ev) => addEventListener(ev, onChange));
    return () => events.forEach((ev) => removeEventListener(ev, onChange));
  }, []);

  const go = useCallback((ref) => {
    const url = refToUrl(ref.tool || ref.about ? ref : { ...ref, tool: 'text' });
    const here = PATH_MODE ? location.pathname + location.hash : location.hash;
    if (here === url) setRoute(read());
    else navigate(url);
  }, []);

  return [route, go];
}
