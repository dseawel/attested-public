// Read's Sources layer: for a chapter, each verse's source (J, E, D, P, or ? where scholars differ most), and
// where a verse divides, the BSB chunk its second half begins at. Built from the book-wide assignments
// (data/torahSources.js) and, on top of them, the finer divisions in data/wovenPassages.js.
import { TORAH_SOURCES } from './torahSources.js';
import { unweaveUnits } from './sources.js';
import { WOVEN } from './wovenPassages.js';

let INDEX = null;
function build() {
  const idx = new Map();
  const add = (un, finer) => {
    for (const u of unweaveUnits(un)) {
      const k = `${un.book}-${u.c}`;
      if (!idx.has(k)) idx.set(k, { verses: new Map() });
      const ch = idx.get(k);
      const split = un.splits[`${u.c}:${u.v}`] ?? null;
      const was = ch.verses.get(u.v);
      // A woven passage replaces the book-wide entry for its verses (it may divide them differently).
      const next = !was || (finer && !was.finer) ? { split, finer } : { ...was, split };
      next[u.half ?? 'a'] = u.src;
      ch.verses.set(u.v, next);
    }
  };
  for (const b of TORAH_SOURCES) add(b, false);
  for (const w of WOVEN) add(w, true);
  return idx;
}

// { verses: Map verse -> { a, b?, c?, split } } or null where nothing is assigned.
export function sourcesIn(slug, chapter) {
  INDEX ??= build();
  return INDEX.get(`${slug}-${chapter}`) ?? null;
}
