// Gospel Parallels: a small summary of every passage, for the whole-book bar in the header.
// For each passage, each Gospel that has it (as the writer), and each set of the other Gospels that could be
// its sources: how many of the writer's Greek words were copied word for word from each source, from both,
// or adapted. Run after pipeline/parallels.py: node scripts/gp-summary.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { analyze } from '../src/lib/parallels.js';

const dir = new URL('../public/data/parallels/', import.meta.url);
const index = JSON.parse(readFileSync(new URL('index.json', dir)));
const groups = {};
for (const f of readdirSync(dir).filter((x) => /^g-\d+\.json$/.test(x))) groups[+f.slice(2, -5)] = JSON.parse(readFileSync(new URL(f, dir)));

const G = ['mk', 'mt', 'lk'];
const out = {};
for (const meta of index.passages) {
  const p = groups[meta.g]?.[meta.f];
  if (!p) continue;
  const row = {};
  for (const w of G) {
    if (!p.cols[w]) continue;
    const others = G.filter((g) => g !== w && p.cols[g]);
    const sets = [...others.map((g) => [g]), ...(others.length === 2 ? [others] : [])];
    const r = { t: analyze(p, w, []).stats.total };
    for (const s of sets) {
      const { forWriter } = analyze(p, w, s);
      // [word for word from the first source only, from the second only, from both, adapted]
      const c = [0, 0, 0, 0];
      const kind = (m) => (!m ? '.' : m.cls !== 'v' ? 'e' : m.from.length > 1 ? 'c' : m.from[0] === s[0] ? 'a' : 'b');
      for (const m of forWriter.values()) {
        if (m.cls !== 'v') c[3]++;
        else if (m.from.length > 1) c[2]++;
        else c[m.from[0] === s[0] ? 0 : 1]++;
      }
      // Where in the passage the matches fall: its words, in order, cut into 16 slices. For each, three digits (0-9):
      // how much of the slice came from the first source, from the second (a word both share counts half to each),
      // and how much is reworded. The whole-book bar draws each passage this way, start at the top.
      const keys = p.cols[w].flatMap((v) => v.words.map((_, i) => v.o + i));
      let slices = '';
      for (let k = 0; k < 16; k++) {
        const part = keys.slice(Math.floor((k * keys.length) / 16), Math.floor(((k + 1) * keys.length) / 16));
        let a = 0, b = 0, e = 0;
        for (const key of part) {
          const m = forWriter.get(key);
          if (!m) continue;
          if (m.cls !== 'v') { e++; continue; }
          const share = 1 / m.from.length;
          if (m.from.includes(s[0])) a += share;
          if (s[1] && m.from.includes(s[1])) b += share;
        }
        const n = part.length || 1;
        slices += [a, b, e].map((x) => Math.min(9, Math.round((x / n) * 9))).join('');
      }
      c.push(slices);
      // The same words as runs, start to end: one letter per kind (a first source, b second, c both, e reworded,
      // . the writer's own) and how many words in a row, e.g. "a12.5e3". The bar draws each passage from these.
      let runs = '', last = '', n = 0;
      for (const key of keys) {
        const ch = kind(forWriter.get(key));
        if (ch === last) n++;
        else { if (n) runs += last + n; last = ch; n = 1; }
      }
      if (n) runs += last + n;
      c.push(runs);
      r[s.join('+')] = c;
    }
    row[w] = r;
  }
  out[meta.n] = row;
}
writeFileSync(new URL('summary.json', dir), JSON.stringify(out));
console.log(`summary.json: ${Object.keys(out).length} passages`);
