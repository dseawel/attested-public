import { HOSTS } from '../config.js';
// Parsing references typed by people ("Mk 1:2-4", "1 cor 13", "Mark 1. 2")
// and converting between references and URLs.
//
// On attested.study the app uses real paths, which search engines can index:
//   /mark/1, /mark/1/2-4          Text (chapter, highlighted verses)
//   /p, /p/11, /p/11/luke         Parallels (passage, Gospel being authored); /p/k3/chronicles for Kings & Chronicles.
//                                 (Parallels was at /gp: old links still open, and the server sends them to /p.)
//   /how-it-works, /how-it-works#bsb   the explainer
// Anywhere else (a preview, an artifact, a file) it falls back to the older hash URLs
// (#mark-1-2-4, #parallels-11-luke, #about-bsb), which work without a server.
import { ALL_BOOKS as BOOKS } from '../data/books.js';
import { libBySlug } from '../data/library.js';

// "I Corinthians", "1st John", "First Peter" -> "1 corinthians", "1 john", "1 peter"
function normalizeBookText(s) {
  return s
    .toLowerCase()
    .replace(/\./g, ' ')
    .replace(/^(iii|3rd|third)\s*/, '3 ')
    .replace(/^(ii|2nd|second)\s*/, '2 ')
    .replace(/^(i|1st|first)\s+/, '1 ')
    .replace(/^([123])(?=[a-z])/, '$1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

// All books whose name or an alias starts with what was typed.
export function matchBooks(text) {
  const q = normalizeBookText(text);
  if (!q) return [];
  const compact = q.replace(/\s/g, '');
  const scored = [];
  for (const b of BOOKS) {
    const names = [b.name.toLowerCase(), ...b.aliases];
    let best = Infinity;
    for (const n of names) {
      if (n === q || n.replace(/\s/g, '') === compact) best = Math.min(best, 0);
      else if (n.startsWith(q) || n.replace(/\s/g, '').startsWith(compact)) best = Math.min(best, 1);
    }
    if (best < Infinity) scored.push([best, b]);
  }
  return scored.sort((a, b) => a[0] - b[0]).map(([, b]) => b);
}

// Returns { book, chapter, from, to } or { error }.
export function parseReference(input) {
  const text = input.trim();
  if (!text) return { error: 'Type a reference such as “Mark 1:2”.' };
  // book text, then optional chapter, then optional :verse or :verse-verse
  const m = text.match(/^(.*?[a-z].*?)\s*(\d+)?\s*(?:[:.]\s*(\d+)\s*(?:[-–—]\s*(\d+))?)?\s*$/i);
  if (!m) return { error: `Didn’t recognize “${text}” — try “Mark 1:2”.` };
  const [, bookText, ch, v1, v2] = m;
  const book = matchBooks(bookText)[0];
  if (!book) return { error: `Didn’t recognize “${bookText.trim()}” — try “Mark 1:2”.` };
  const chapter = ch ? Number(ch) : 1;
  if (chapter < 1 || chapter > book.chapters) {
    return { error: `${book.name} has ${book.chapters} chapter${book.chapters > 1 ? 's' : ''}.` };
  }
  const from = v1 ? Number(v1) : null;
  let to = v2 ? Number(v2) : from;
  if (from && to < from) to = from;
  return { tool: 'text', book, chapter, from, to };
}

const WRITERS = { matthew: 'mt', mark: 'mk', luke: 'lk', 'samuel-kings': 'sk', chronicles: 'ch' };
const WRITER_SLUG = { mt: 'matthew', mk: 'mark', lk: 'luke', sk: 'samuel-kings', ch: 'chronicles' };

export function refToHash(ref) {
  if (ref.about) return ref.anchor ? `#${ref.anchor}` : '#about';
  if (ref.word) return `#word-${ref.word}`;
  if (ref.profile) return `#profile-${WRITER_SLUG[ref.profile]}`;
  if (ref.tool === 'parallels' && ref.q) return '#gp-q';
  if (ref.tool === 'parallels' && ref.first) return '#gp-first';
  if (ref.tool === 'parallels' && ref.why) return '#gp-why';
  if (ref.tool === 'parallels' && ref.improve) return '#gp-improve';
  if (ref.tool === 'parallels' && ref.thomas) return '#gp-thomas';
  if (ref.tool === 'parallels' && ref.history) return '#gp-history';
  if (ref.tool === 'parallels' && ref.bsb) return '#gp-bsb';
  if (ref.tool === 'parallels') {
    let h = '#parallels';
    if (ref.passage) h += `-${ref.passage}`;
    if (ref.passage && ref.writer) h += `-${WRITER_SLUG[ref.writer]}`;
    if (ref.passage && ref.writer && ref.choices) h += '-choices';
    return h;
  }
  if (ref.tool === 'library') return `#library-${ref.lib}-${ref.chapter ?? 1}${ref.from ? `-${ref.from}` : ''}`;
  const { book, chapter, from, to } = ref;
  let h = `#${book.slug}-${chapter}`;
  if (from) h += `-${from}`;
  if (to && to !== from) h += `-${to}`;
  return h;
}

export function hashToRef(hash) {
  const h = hash.replace(/^#/, '');
  if (h === 'about' || h.startsWith('about-')) return { about: true, anchor: h };
  const wd = h.match(/^word-(h?)(\d+)$/i);
  if (wd) return { tool: 'text', word: `${wd[1] ? 'H' : ''}${Number(wd[2])}` };
  // A writer's profile: #profile-luke
  if (h === 'gp-q') return { tool: 'parallels', q: true };
  if (h === 'gp-first') return { tool: 'parallels', first: true };
  if (h === 'gp-why') return { tool: 'parallels', why: true };
  if (h === 'gp-improve') return { tool: 'parallels', improve: true };
  if (h === 'gp-thomas') return { tool: 'parallels', thomas: true };
  if (h === 'gp-history') return { tool: 'parallels', history: true };
  if (h === 'gp-bsb') return { tool: 'parallels', bsb: true };
  // Other writings: #library-didache-3, #library-gospel-of-thomas-1-77
  // A book's own name can end in a number (psalm-151, athanasius-39), so the longest known name wins.
  const lr = h.match(/^library-([a-z0-9-]+)$/);
  if (lr) {
    const bits = lr[1].split('-');
    for (let k = bits.length; k > 0; k -= 1) {
      const slug = bits.slice(0, k).join('-');
      const rest = bits.slice(k);
      if (libBySlug(slug) && rest.length <= 2 && rest.every((x) => /^\d+$/.test(x))) {
        return { tool: 'library', lib: slug, chapter: Number(rest[0] ?? 1), from: rest[1] ? Number(rest[1]) : null };
      }
    }
    const lb = lr[1].match(/^([a-z0-9-]+?)-(\d+)(?:-(\d+))?$/);
    if (lb) return { tool: 'library', lib: lb[1], chapter: Number(lb[2]), from: lb[3] ? Number(lb[3]) : null };
  }
  const w = h.match(/^profile-(matthew|mark|luke)$/);
  if (w) return { tool: 'parallels', profile: WRITERS[w[1]] };
  // Parallels: #parallels, #parallels-11, #parallels-11-luke (passage ids can be like 237a)
  const p = h.match(/^parallels(?:-([0-9]+[a-z]?|k[0-9]+))?(?:-(matthew|mark|luke|samuel-kings|chronicles))?(-choices)?$/);
  if (p) return { tool: 'parallels', passage: p[1] ?? null, writer: p[2] ? WRITERS[p[2]] : null, ...(p[3] && p[1] && p[2] ? { choices: true } : {}) };
  const m = h.match(/^((?:[123]-)?[a-z]+)-(\d+)(?:-(\d+))?(?:-(\d+))?$/);
  if (!m) return null;
  const book = BOOKS.find((b) => b.slug === m[1]);
  if (!book) return null;
  const from = m[3] ? Number(m[3]) : null;
  return { tool: 'text', book, chapter: Number(m[2]), from, to: m[4] ? Number(m[4]) : from };
}

// A writer's profile page: /p/profile/luke (#profile-luke without a server).
export const profileUrl = (writer) => refToUrl({ tool: 'parallels', profile: writer });
// "What about Q?" inside Gospel Parallels: /p/q (#gp-q without a server).
export const gpQUrl = () => refToUrl({ tool: 'parallels', q: true });
export const gpThomasUrl = () => refToUrl({ tool: 'parallels', thomas: true });
// "Which Gospel came first?": /p/first (#gp-first without a server).
export const gpFirstUrl = () => refToUrl({ tool: 'parallels', first: true });
// "Seeing the Gospels side by side", from Tatian to Throckmorton: /p/history (#gp-history without a server).
export const gpHistoryUrl = () => refToUrl({ tool: 'parallels', history: true });
// The translation, from Parallels' ? menu: /p/bsb.
export const gpBsbUrl = () => refToUrl({ tool: 'parallels', bsb: true });
// How the matching works, where it's weak and who to hear from: /p/improve.
export const gpImproveUrl = () => refToUrl({ tool: 'parallels', improve: true });
export const gpWhyUrl = () => refToUrl({ tool: 'parallels', why: true });

export function refLabel({ book, chapter, from, to }) {
  let s = book.chapters === 1 ? book.name : `${book.name} ${chapter}`;
  if (from) s += `${book.chapters === 1 ? ' ' : ':'}${from}`;
  if (to && to !== from) s += `–${to}`;
  return s;
}

// Real paths only where a server sends every path to the app (the live site, Vite's dev server).
export const PATH_MODE = typeof location !== 'undefined'
  && (HOSTS.some((h) => location.hostname === h || location.hostname.endsWith(`.${h}`)) || /\.(pages|workers)\.dev$/.test(location.hostname)
    || (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !location.pathname.endsWith('.html')));

export function refToPath(ref) {
  if (ref.about) {
    const section = ref.anchor && ref.anchor !== 'about' ? ref.anchor.replace(/^about-/, '') : '';
    return section ? `/how-it-works#${section}` : '/how-it-works';
  }
  if (ref.word) return `/word/${String(ref.word).toLowerCase()}`; // Hebrew: /word/h1697
  if (ref.profile) return `/p/profile/${WRITER_SLUG[ref.profile]}`;
  if (ref.tool === 'parallels' && ref.q) return '/p/q';
  if (ref.tool === 'parallels' && ref.first) return '/p/first';
  if (ref.tool === 'parallels' && ref.why) return '/p/why';
  if (ref.tool === 'parallels' && ref.improve) return '/p/improve';
  if (ref.tool === 'parallels' && ref.thomas) return '/p/thomas';
  if (ref.tool === 'parallels' && ref.history) return '/p/history';
  if (ref.tool === 'parallels' && ref.bsb) return '/p/bsb';
  if (ref.tool === 'parallels') {
    let p = '/p';
    if (ref.passage) p += `/${ref.passage}`;
    if (ref.passage && ref.writer) p += `/${WRITER_SLUG[ref.writer]}`;
    if (ref.passage && ref.writer && ref.choices) p += '/choices';
    return p;
  }
  if (ref.tool === 'library') return `/library/${ref.lib}/${ref.chapter ?? 1}${ref.from ? `/${ref.from}` : ''}`;
  const { book, chapter, from, to } = ref;
  let p = `/${book.slug}/${chapter}`;
  if (from) p += `/${from}`;
  if (to && to !== from) p += `-${to}`;
  return p;
}

export function pathToRef(pathname, hash = '') {
  const parts = pathname.toLowerCase().replace(/\/index\.html$/, '').split('/').filter(Boolean);
  if (!parts.length) return null;
  if (parts[0] === 'how-it-works') {
    const section = hash.replace(/^#/, '');
    return { about: true, anchor: section ? `about-${section}` : 'about' };
  }
  if (parts[0] === 'word' && /^h?\d+$/i.test(parts[1] ?? '')) return { tool: 'text', word: `${/^h/i.test(parts[1]) ? 'H' : ''}${Number(parts[1].replace(/\D/g, ''))}` };
  if (parts[0] === 'gp') parts[0] = 'p'; // Parallels' old address
  if (parts[0] === 'p' && parts[1] === 'q') return { tool: 'parallels', q: true };
  if (parts[0] === 'p' && parts[1] === 'first') return { tool: 'parallels', first: true };
  if (parts[0] === 'p' && parts[1] === 'why') return { tool: 'parallels', why: true };
  if (parts[0] === 'p' && parts[1] === 'improve') return { tool: 'parallels', improve: true };
  if (parts[0] === 'p' && parts[1] === 'thomas') return { tool: 'parallels', thomas: true };
  if (parts[0] === 'p' && parts[1] === 'history') return { tool: 'parallels', history: true };
  if (parts[0] === 'p' && parts[1] === 'bsb') return { tool: 'parallels', bsb: true };
  if (parts[0] === 'library' && parts[1]) return { tool: 'library', lib: parts[1], chapter: Number(parts[2] ?? 1) || 1, from: Number(parts[3]) || null };
  if (parts[0] === 'p' && parts[1] === 'profile' && WRITERS[parts[2]]) return { tool: 'parallels', profile: WRITERS[parts[2]] };
  if (parts[0] === 'p') {
    const passage = parts[1] && /^(?:[0-9]+[a-z]?|k[0-9]+)$/.test(parts[1]) ? parts[1] : null;
    const writer = WRITERS[parts[2]] ?? null;
    return { tool: 'parallels', passage, writer, ...(passage && writer && parts[3] === 'choices' ? { choices: true } : {}) };
  }
  const book = BOOKS.find((b) => b.slug === parts[0]);
  if (!book) return null;
  const chapter = Number(parts[1]) || 1;
  const v = parts[2]?.match(/^(\d+)(?:-(\d+))?$/);
  const from = v ? Number(v[1]) : null;
  return { tool: 'text', book, chapter, from, to: v?.[2] ? Number(v[2]) : from };
}

// The link for a place, in whichever URL style this page uses.
export const refToUrl = (ref) => (PATH_MODE ? refToPath(ref) : refToHash(ref));
// A link to the explainer, optionally to one section ('bsb', 'parallels', 'timeline').
export const aboutUrl = (section) => refToUrl({ about: true, anchor: section ? `about-${section}` : 'about' });

// Where the current URL points.
export function locationToRef() {
  if (!PATH_MODE) return hashToRef(location.hash);
  return pathToRef(location.pathname, location.hash);
}
// A word study: every place a word appears, by Strong's number. Greek G1401 -> /word/1401, Hebrew H1697 -> /word/h1697.
export const wordUrl = (strongs) => refToUrl({ tool: 'text', word: `${/^h/i.test(String(strongs)) ? 'H' : ''}${Number(String(strongs).replace(/\D/g, ''))}` });
