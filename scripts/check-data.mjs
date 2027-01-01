// Sanity checks on public/data: every file parses, and every chapter has the shape the app expects.
// Run in CI so a bad data rebuild can never reach production.
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../public/data/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
let problems = 0;
const fail = (msg) => { console.error(`✗ ${msg}`); problems++; };

const catalog = JSON.parse(readFileSync(new URL('witnesses.json', dir)));
const ids = new Set(catalog.witnesses.map((w) => w.id));
if (ids.size === 0) fail('witnesses.json has no witnesses');

for (const f of files.filter((f) => /^[a-z0-9-]+-\d\d\.json$/.test(f))) {
  let data;
  try { data = JSON.parse(readFileSync(new URL(f, dir))); } catch (e) { fail(`${f}: ${e.message}`); continue; }
  if (!Array.isArray(data.verses) || data.verses.length === 0) fail(`${f}: no verses`);
  // Old Testament chapters carry the Hebrew and the BSB but no manuscript evidence (no scores or witnesses),
  // and a verse may have English with no Hebrew behind it (marked nohe, like Nehemiah 7:68).
  const ot = data.testament === 'ot';
  for (const v of data.verses ?? []) {
    if (v.omitted) continue;
    const plain = ot && v.chunks?.length && v.chunks.every((c) => c.nohe);
    if ((!v.words?.length && !plain) || !v.chunks?.length) fail(`${f} verse ${v.v}: missing words or chunks`);
    for (const c of v.chunks ?? []) if (!(ot && c.nohe) && !v.words?.[c.m]) fail(`${f} verse ${v.v}: chunk points at missing word ${c.m}`);
    for (const w of v.words ?? []) {
      if (w.c != null && (w.c < 0 || w.c > 100)) fail(`${f} verse ${v.v}: score out of range`);
      if (!ot) for (const id of Object.keys(w.w ?? {})) if (!ids.has(id)) fail(`${f} verse ${v.v}: unknown witness ${id}`);
      if (!ot && !w.w) fail(`${f} verse ${v.v}: a Greek word without witnesses`);
    }
  }
}

const chapters = files.filter((f) => /^[a-z0-9-]+-\d\d\.json$/.test(f)).length;
if (files.filter((f) => /^mark-\d\d\.json$/.test(f)).length !== 16) fail('expected 16 chapters of Mark');
const par = JSON.parse(readFileSync(new URL('parallels/index.json', dir)));
for (const p of par.passages) {
  try {
    const d = JSON.parse(readFileSync(new URL(`parallels/g-${String(p.g).padStart(2, '0')}.json`, dir)))[p.f];
    if (Object.keys(d.cols).length < 2) fail(`parallel ${p.n}: fewer than two Gospels`);
  } catch (e) { fail(`parallel ${p.n}: ${e.message}`); }
}
if (par.passages.length < 100) fail(`only ${par.passages.length} parallel passages`);
// Kings & Chronicles: each passage has both sides.
const kpar = JSON.parse(readFileSync(new URL('parallels-ot/index.json', dir)));
for (const p of kpar.passages) {
  try {
    const d = JSON.parse(readFileSync(new URL(`parallels-ot/g-${String(p.g).padStart(2, '0')}.json`, dir)))[p.f];
    if (!d.cols.sk?.length || !d.cols.ch?.length) fail(`Kings & Chronicles ${p.n}: a side is empty`);
  } catch (e) { fail(`Kings & Chronicles ${p.n}: ${e.message}`); }
}
// Thomas: 114 sayings in order, each with text; every Gospel parallel points at verses that exist.
const th = JSON.parse(readFileSync(new URL('thomas.json', dir)));
const verseCache = {};
const hasVerse = (b, c, v) => {
  const f = `${b}-${String(c).padStart(2, '0')}.json`;
  verseCache[f] ??= new Set(JSON.parse(readFileSync(new URL(f, dir))).verses.map((x) => x.v));
  return verseCache[f].has(v);
};
if (th.sayings.length !== 114) fail(`Thomas: ${th.sayings.length} sayings, expected 114`);
th.sayings.forEach((s, i) => {
  if (s.n !== i + 1) fail(`Thomas: saying ${s.n} out of order`);
  if (!s.text?.length) fail(`Thomas ${s.n}: no text`);
  for (const [b, c, v1, v2] of s.par ?? []) {
    if (!['matthew', 'mark', 'luke', 'john'].includes(b) || v2 < v1) fail(`Thomas ${s.n}: bad parallel ${b} ${c}:${v1}-${v2}`);
    else for (let v = v1; v <= v2; v++) if (!hasVerse(b, c, v)) fail(`Thomas ${s.n}: no ${b} ${c}:${v}`);
  }
});
// Other writings: every ready book has its file, the right number of chapters, and English and the original in
// every verse.
const { READY } = await import('../src/data/library.js');
for (const b of READY) {
  try {
    const d = JSON.parse(readFileSync(new URL(`library/${b.slug}.json`, dir)));
    const want = b.unit === 'sayings' ? 1 : b.n;
    if (!d.onePage && d.chapters.length !== want) fail(`${b.name}: ${d.chapters.length} chapters, expected ${want}`);
    for (const c of d.chapters) for (const v of c.verses) {
      // A verse may lack one side where the English and the original number verses differently, never both;
      // a book with no open original (`lang` null) is English throughout.
      if (!v.en?.trim() && !v.or?.length) fail(`${b.name} ${c.n}:${v.v}: empty`);
      if (!d.lang && !v.en?.trim()) fail(`${b.name} ${c.n}:${v.v}: no English`);
    }
    if (b.unit === 'sayings' && d.chapters[0].verses.filter((v) => v.v > 0).length !== b.n) fail(`${b.name}: expected ${b.n} sayings`);
  } catch (e) { fail(`${b.name}: ${e.message}`); }
}
if (problems) process.exit(1);
console.log(`✓ ${chapters} chapters, witness catalog, ${par.passages.length} Gospel and ${kpar.passages.length} Kings & Chronicles passages, Thomas's ${th.sayings.length} sayings and ${READY.length} books of Other writings look good`);
