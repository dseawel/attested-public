// The Documentary Hypothesis, made visible: the sources scholars find woven together in the Torah.
// The classic model (Wellhausen, 1870s–80s; S. R. Driver, 1891) has four: J, E, D and P. Today the Priestly
// source is widely agreed; a separate E is debated, so by default the non-Priestly material shows as one
// strand, J, and "Split J and E" divides it the classic way.
// These four are the one exception to "colors belong to books": here a color marks a writer within a book.

// JE: non-Priestly material Driver leaves undivided. It is J when J and E are one strand, and JE (striped in both
// colors) when split.
export const lensMap = (split) => (split ? (s) => s : (s) => (s === 'E' || s === 'JE' ? 'J' : s));

// A divided verse's cuts (one chunk index, or a list for three parts) and the part ('a', 'b', 'c') a chunk is in.
export const cutsOf = (split) => (split == null ? [] : [].concat(split));
export const partAt = (split, ci) => 'abc'[cutsOf(split).filter((x) => ci >= x).length];
// The part of a Hebrew word: by its chunk if it has one, else by where it falls among the words chunks own.
export function partOfWord(verse, split, wi) {
  const cuts = cutsOf(split);
  if (!cuts.length) return 'a';
  const chunks = verse.chunks ?? [];
  const ci = chunks.findIndex((x) => (x.g ?? (x.m != null ? [x.m] : [])).includes(wi));
  if (ci >= 0) return partAt(split, ci);
  const first = cuts.map((k) => Math.min(...chunks.slice(k).flatMap((x) => x.g ?? (x.m != null ? [x.m] : []))));
  return 'abc'[first.filter((f) => wi >= f).length];
}

// A passage's parts, in order: "S c:v[a|b](-[c:]v[a|b])", S one of J E D P, or ? where scholars differ most.
// `splits`: where a verse divides into its a and b halves, as the index of the BSB chunk that begins b.
const parseRef = (s, c0) => {
  const m = s.match(/^(?:(\d+):)?(\d+)([abc]?)$/);
  return { c: m[1] ? +m[1] : c0, v: +m[2], half: m[3] || null };
};
export function parseParts(spec) {
  return spec.split(';').map((p) => p.trim()).filter(Boolean).map((p) => {
    const [src, range] = p.split(/\s+/);
    const [a, b] = range.split('-');
    const from = parseRef(a, null);
    const to = b ? parseRef(b, from.c) : from;
    return { src, from, to };
  });
}

// Every half-verse unit of an unwoven passage, in order, with its source (? where scholars differ most).
// A verse listed in `splits` has an a and a b half; any other is whole.
export function unweaveUnits(un) {
  const parts = parseParts(un.parts);
  const order = (c, v, h) => c * 10000 + v * 10 + (h ? ' abc'.indexOf(h) : 0);
  const out = [];
  for (const [c, f, t] of un.ranges) {
    for (let v = f; v <= t; v += 1) {
      const n = cutsOf(un.splits[`${c}:${v}`]).length;
      for (const half of n ? [...'abc'.slice(0, n + 1)] : [null]) {
        const at = order(c, v, half);
        const part = parts.find((p) => at >= order(p.from.c, p.from.v, p.from.half === 'a' ? null : p.from.half)
          && at <= order(p.to.c, p.to.v, p.to.half ?? 'c'));
        out.push({ c, v, half, src: part?.src ?? '?' });
      }
    }
  }
  return out;
}
