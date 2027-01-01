// How to say a Hebrew word, spelled out in English letters with the stressed syllable in capitals:
// בְּרֵאשִׁית -> beh-reh-SHEET. Modern Hebrew sounds (what most readers will hear today), read from the vowel points
// of the Masoretic text. Rule-based: stress is the last syllable unless the word's shape says otherwise (מֶלֶךְ
// MEH-lekh, שָׁמַיִם shah-MAH-yim), and a few vowels (qamets qatan, some shevas) can't be told apart from the points
// alone, so a rare word may come out a little off.

const SHEVA = 'ְ', HSEGOL = 'ֱ', HPATAH = 'ֲ', HQAMETS = 'ֳ', HIRIQ = 'ִ', TSERE = 'ֵ',
  SEGOL = 'ֶ', PATAH = 'ַ', QAMETS = 'ָ', HOLAM = 'ֹ', HOLAM_V = 'ֺ', QUBUTS = 'ֻ',
  DAGESH = 'ּ', SHIN_DOT = 'ׁ', SIN_DOT = 'ׂ', QAMETS_Q = 'ׇ';
const VOWEL = { [HSEGOL]: 'e', [HPATAH]: 'a', [HQAMETS]: 'o', [HIRIQ]: 'i', [TSERE]: 'e', [SEGOL]: 'e', [PATAH]: 'a',
  [QAMETS]: 'a', [HOLAM]: 'o', [HOLAM_V]: 'o', [QUBUTS]: 'u', [QAMETS_Q]: 'o' };
const BGDKPT = new Set('בגדכפת');
const FINAL = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const CONS = { 'א': '', 'ב': 'v', 'ג': 'g', 'ד': 'd', 'ה': 'h', 'ו': 'v', 'ז': 'z', 'ח': 'kh', 'ט': 't', 'י': 'y',
  'כ': 'kh', 'ל': 'l', 'מ': 'm', 'נ': 'n', 'ס': 's', 'ע': '', 'פ': 'f', 'צ': 'ts', 'ק': 'k', 'ר': 'r', 'ש': 'sh', 'ת': 't' };
const HARD = { 'ב': 'b', 'כ': 'k', 'פ': 'p' };

// Letters with their points: { ch, final, dagesh, shin, sin, v (vowel letter or SHEVA or '') }.
function letters(word) {
  const out = [];
  for (const c of word.normalize('NFD')) {
    if (/[א-ת]/.test(c)) out.push({ ch: FINAL[c] ?? c, final: !!FINAL[c], dagesh: false, shin: false, sin: false, v: '' });
    else if (!out.length) continue;
    else if (c === DAGESH) out.at(-1).dagesh = true;
    else if (c === SHIN_DOT) out.at(-1).shin = true;
    else if (c === SIN_DOT) out.at(-1).sin = true;
    else if (c === SHEVA || VOWEL[c]) out.at(-1).v = c;
  }
  return out;
}

// One word (no maqaf) to syllables: [{ s: 'beh', open: true }].
function syllables(word) {
  const ls = letters(word);
  if (!ls.length) return [];
  // Each consonant's sound, and the vowel that follows it.
  const seq = []; // { c: consonant sound, v: vowel sound or '' , silentSheva }
  for (let i = 0; i < ls.length; i++) {
    const l = ls[i], next = ls[i + 1];
    let c = CONS[l.ch] ?? '';
    if (HARD[l.ch] && l.dagesh) c = HARD[l.ch];
    if (l.ch === 'ש') c = l.sin ? 's' : 'sh';
    let v = l.v === SHEVA ? '' : (VOWEL[l.v] ?? '');
    // Vav as a vowel: holam male (וֹ) or shuruq (וּ), carried by the consonant before it.
    if (l.ch === 'ו' && !l.v && seq.length && (l.dagesh || ls[i].v === HOLAM)) {
      const prev = seq.at(-1);
      if (!prev.v) { prev.v = l.dagesh ? 'u' : 'o'; prev.shv = false; continue; }
    }
    if (l.ch === 'ו' && (l.v === HOLAM || l.v === HOLAM_V) && seq.length && !seq.at(-1).v) { seq.at(-1).v = 'o'; seq.at(-1).shv = false; continue; }
    if (l.ch === 'ו' && l.dagesh && !l.v && !seq.length) { seq.push({ c: '', v: 'u' }); continue; } // וּ "and" before b/m/p
    // Yod as a vowel letter after i or e (and silent aleph after a vowel): lengthens it, adds no sound.
    if (l.ch === 'י' && !l.v && seq.length && /[ie]/.test(seq.at(-1).v) && !(next && VOWEL[next.v] === undefined && next.v !== SHEVA && false)) {
      const prev = seq.at(-1);
      if (prev.v === 'i') prev.v = 'ee'; else if (prev.v === 'e') prev.v = 'ei';
      continue;
    }
    if (l.ch === 'א' && !l.v && seq.length && seq.at(-1).v) continue;
    // Final he with no point is silent (a vowel letter).
    if (l.ch === 'ה' && !l.v && !l.dagesh && i === ls.length - 1 && seq.length && seq.at(-1).v) continue;
    // Patah furtive: under a final ח, ע or ה with mappiq, the vowel comes before the consonant (רוּחַ ROO-akh).
    if (l.v === PATAH && i === ls.length - 1 && (l.ch === 'ח' || l.ch === 'ע' || (l.ch === 'ה' && l.dagesh))) {
      seq.push({ c: '', v: 'a', furtive: true }); seq.push({ c, v: '' }); continue;
    }
    // A doubled consonant (dagesh forte: not at the start, after a vowel) closes the syllable before as well.
    const doubled = l.dagesh && i > 0 && seq.length && seq.at(-1).v && l.ch !== 'ה' && l.ch !== 'ו';
    if (doubled && c) seq.push({ c, v: '', closer: true });
    // A sheva is spoken at the start of a word, after another sheva, or under a doubled consonant.
    const shevaSpoken = l.v === SHEVA && next && (i === 0 || (seq.length && seq.at(-1).shv) || doubled);
    if (shevaSpoken) v = 'e';
    seq.push({ c, v, pt: shevaSpoken ? SHEVA : l.v, shv: l.v === SHEVA && !shevaSpoken });
  }
  // Group into syllables: onset consonant(s) + vowel, with following vowelless consonants closing it.
  const syl = [];
  for (let i = 0; i < seq.length; i++) {
    const x = seq[i];
    if (x.v) {
      syl.push({ on: x.c, v: x.v, pt: x.pt, coda: '', furtive: x.furtive });
    } else if (syl.length) {
      // A vowelless consonant: closes the syllable before, unless the next sound starts its own syllable with it.
      syl.at(-1).coda += x.c;
    } else {
      // Word-initial cluster with a silent sheva (rare in pointed text): attach to the next onset.
      const n = seq[i + 1];
      if (n) n.c = x.c + n.c;
    }
  }
  return syl;
}

function stressAt(syl) {
  const n = syl.length;
  if (n < 2) return n - 1;
  // A furtive patah (רוּחַ ROO-akh) is a glide, never stressed.
  if (syl[n - 1].furtive) return n - 2;
  const last = syl[n - 1], prev = syl[n - 2];
  const full = (p) => p === SEGOL || p === TSERE || p === HOLAM || p === PATAH || p === QAMETS;
  // Segolates (מֶלֶךְ, חֹשֶׁךְ, נַעַר): a closed last syllable with segol (or patah after patah), after a full vowel.
  if (last.coda && !prev.coda && full(prev.pt) && (last.pt === SEGOL || (last.pt === PATAH && prev.pt === PATAH))) return n - 2;
  // The dual and -ayim plurals (שָׁמַיִם, מַיִם): -AH-yim.
  if (last.on === 'y' && last.v === 'i' && last.coda === 'm' && prev.v === 'a') return n - 2;
  return n - 1;
}

const spell = (s, open) => {
  // Open syllables spell their vowel long, the way an English reader would say it.
  if (!open) return s.v === 'ee' ? 'ee' : s.v === 'ei' ? 'ay' : s.v;
  return { a: 'ah', e: 'eh', i: 'ee', o: 'oh', u: 'oo', ee: 'ee', ei: 'ay' }[s.v] ?? s.v;
};

// The divine name is written with the vowels of Adonai; scholars read it Yahweh.
const NAME = /^[\u05B0-\u05C7]*י[\u05B0-\u05C7]*ה[\u05B0-\u05C7]*ו[\u05B0-\u05C7]*ה[\u05B0-\u05C7]*$/;

export function sayHebrew(word) {
  if (!word) return '';
  return word.replace(/[֑-ֽֿ֯׀׃-׆]/g, '').split(/[־\s]+/).filter(Boolean).map((w) => {
    // (a prefix such as ו, ב, ל or מ before it is dropped first)
    const nfd = w.normalize('NFD');
    const pre = nfd.match(/^(?:[\u05D5\u05D1\u05DB\u05DC\u05DE][\u05B0-\u05C7]*)+(?=\u05D9)/)?.[0] ?? '';
    if (NAME.test(nfd.slice(pre.length))) return [...syllables(pre).map((x) => `${x.on}${spell(x, !x.coda)}${x.coda}`), 'yah', 'WEH'].join('-');
    const syl = syllables(w);
    if (!syl.length) return '';
    const st = stressAt(syl);
    return syl.map((s, i) => {
      const t = `${s.on}${spell(s, !s.coda)}${s.coda}`;
      return i === st && syl.length > 1 ? t.toUpperCase() : t;
    }).join('-');
  }).filter(Boolean).join(' ');
}
