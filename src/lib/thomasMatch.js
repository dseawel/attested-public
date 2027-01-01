import { bookBySlug } from '../data/books.js';
import { refToUrl } from './reference.js';

// Matching Thomas's sayings with the Gospels: names, links, the words worth marking, and which parallels tell the
// same scene. Shared by Thomas beside the Gospels and the Gospel of Thomas in Other writings.
export const ABBR = { matthew: 'mt', mark: 'mk', luke: 'lk', john: 'jn' };
export const NAME = { matthew: 'Matthew', mark: 'Mark', luke: 'Luke', john: 'John' };
export const refLabel = ([b, c, v1, v2]) => `${NAME[b]} ${c}:${v1}${v2 > v1 ? `–${v2}` : ''}`;
export const refHref = ([b, c, v1, v2]) => refToUrl({ tool: 'text', book: bookBySlug(b), chapter: c, from: v1, to: v2 > v1 ? v2 : null });

// Words worth marking as shared: not the little ones every sentence has.
const LITTLE = new Set(('a an the and or but of to in on at for with by from into as is are was were be been being am i me my ' +
  'you your he him his she her it its we us our they them their this that these those who whom which what when where why ' +
  'how not no so than then there here also do does did will would shall should can could may might must have has had ' +
  'said say says if because one all any some just even only very more most out up down over under again let ' +
  'jesus disciples to them don’t won’t can’t isn’t it’s they’re you’re i’m he’s that’s there’s what’s who’s ' +
  'go goes went come comes came get gets got make makes made see saw seen like').split(' '));
const stem = (w) => {
  w = w.toLowerCase().replace(/[’']s$/, '');
  for (const s of ['ing', 'ed', 'es', 's']) if (w.length > 4 && w.endsWith(s)) return w.slice(0, -s.length);
  return w;
};
export const keyOf = (w) => (LITTLE.has(w.toLowerCase()) || w.length < 3 ? null : stem(w));
export const keysIn = (text) => new Set((text.match(/[A-Za-z’']+/g) ?? []).map(keyOf).filter(Boolean));

// A verse's English (the BSB), rebuilt from the chapter file's chunks.
export const verseText = (v) => (v?.chunks ?? []).map((c) => `${c.pre ?? ''}${c.t}${c.p ?? ''}`).join(' ').replace(/\s+([,.;:?!’”])/g, '$1');

// Which Gospel parallels tell the same scene: those that some Parallels passage holds together. A verse can sit in
// more than one passage (Mark 10:31 is beside both Matthew 19:30 and Luke 13:30), so a group keeps the passages its
// members all share, and a ref joins only while one is left.
export function scenes(par, index) {
  const passagesOf = (r) => {
    const g = ABBR[r[0]], x = r[1] * 1000 + r[2];
    return new Set((index?.passages ?? []).filter((p) => {
      const s = p.span?.[g];
      return s && x >= s[0] * 1000 + s[1] && x <= s[2] * 1000 + s[3];
    }).map((p) => p.n));
  };
  const groups = [];
  for (const r of par) {
    const mine = passagesOf(r);
    const g = groups.find((x) => !x.refs.some((y) => y[0] === r[0]) && [...x.shared].some((n) => mine.has(n)));
    if (g) { g.refs.push(r); g.shared = new Set([...g.shared].filter((n) => mine.has(n))); }
    else groups.push({ shared: mine, refs: [r] });
  }
  return groups;
}

