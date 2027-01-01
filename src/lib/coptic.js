// A short English gloss for a Coptic word, from its parts (Coptic Scriptorium's analysis, each with the Coptic
// Dictionary Online's sense): one or two words per part, in the Coptic order, the way an interlinear reads
// ("did he say"). Grammatical markers English doesn't need (the object and genitive ⲛ, ϫⲉ before speech, ⲛϭⲓ before a
// late subject) are left out; the first sense stands for the rest, so it is a reading aid, not a translation.

// Function words whose first dictionary sense misleads in a word-by-word line, and one wrong entry (ⲟⲩⲁ, "one").
const OVERRIDE = {
  'ⲛ PREP': '', 'ⲙ PREP': '', 'ϫⲉ CONJ': '', 'ⲛϭⲓ PTC': '', 'ⲉⲣⲉ CFOC': '', 'ⲉ CFOC': '',
  'ⲉⲧⲉⲣⲉ CREL': 'who', 'ⲉⲧ CREL': 'who', 'ⲡⲉϫⲉ VBD': 'said', 'ⲁ APST': 'did', 'ⲛⲁ FUT': 'will', 'ⲛⲁ PREP': 'to',
  'ⲉⲣⲉ CCIRC': 'while', 'ⲛⲧⲉ ACONJ': 'and', 'ⲟⲩⲁ NUM': 'one', 'ⲡⲉⲧⲛ PPOS': 'your', 'ⲧⲉⲧⲛ PPOS': 'your',
  'ⲛⲉⲧⲛ PPOS': 'your', 'ⲛⲧⲱⲧⲛ PPERS': 'you', 'ⲛⲧⲱⲧⲛ PPERO': 'you', 'ⲛⲧⲟⲕ PPERS': 'you', 'ⲛⲧⲟⲕ PPERO': 'you',
  'ϩⲉⲛ ART': 'some', 'ⲟⲩ ART': 'a', 'ⲛⲧⲉ PREP': 'of', 'ⲛⲧⲟⲥ PPERO': 'it', 'ϩⲉ V': 'find', 'ⲥⲱⲕ V': 'lead',
  'ϩⲁⲗⲏⲧ N': 'bird',
};
const NAMES = {
  'ⲓⲏⲥⲟⲩⲥ': 'Jesus', 'ⲑⲱⲙⲁⲥ': 'Thomas', 'ⲇⲓⲇⲩⲙⲟⲥ': 'Didymos', 'ⲓⲟⲩⲇⲁⲥ': 'Judas', 'ⲥⲓⲙⲱⲛ': 'Simon',
  'ⲡⲉⲧⲣⲟⲥ': 'Peter', 'ⲙⲁⲑⲑⲁⲓⲟⲥ': 'Matthew', 'ⲙⲁⲣⲓϩⲁⲙ': 'Mary', 'ⲥⲁⲗⲱⲙⲉ': 'Salome', 'ⲓⲁⲕⲱⲃⲟⲥ': 'James',
  'ⲓⲱϩⲁⲛⲛⲏⲥ': 'John', 'ⲓⲥⲣⲁⲏⲗ': 'Israel', 'ⲓⲟⲩⲇⲁⲓⲁ': 'Judea', 'ⲁⲇⲁⲙ': 'Adam', 'ⲕⲁⲓⲥⲁⲣ': 'Caesar',
  'ⲥⲁⲙⲁⲣⲉⲓⲧⲏⲥ': 'Samaritan', 'ⲓⲟⲩⲇⲁⲓ': 'Jews',
};

const first = (g = '') => g.replace(/\([^)]*\)/g, '').split(/[;,…]/)[0].replace(/\s+/g, ' ').trim();

export function shortGloss(parts) {
  if (!parts?.length) return '';
  const out = [];
  for (const [lem, pos, g] of parts) {
    if (pos === 'PUNCT') continue;
    const key = `${lem} ${pos}`;
    let t = key in OVERRIDE ? OVERRIDE[key] : pos === 'NPROP' ? (NAMES[lem] ?? '') : first(g);
    if (!t && parts.length === 1 && pos === 'CONJ') t = 'that';
    if (t && t !== out.at(-1)) out.push(t);
  }
  return out.join(' ');
}
