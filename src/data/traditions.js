// Where the traditions disagree (Old Testament): curated notes on places where the ancient witnesses
// differ. The OT gets these in place of the NT's word-by-word scores: its Hebrew manuscripts are too
// uniform for scores to mean much, but the Hebrew, the Greek translation and the Dead Sea Scrolls differ
// in places that matter. A note marks words (Hebrew word indices in a verse) or whole verses (bands).
//
// Witness colors: the reading each witness gives, so a note's timeline shows who reads what, and when.

export const TRADITIONS = [
  {
    id: 'goliath-height',
    ref: ['1-samuel', 17, 4],
    words: [9], // שֵׁשׁ "six"
    title: 'Goliath’s height',
    lede: 'Was Goliath about 9 ft 9 in tall, or about 6 ft 9 in? The ancient witnesses split, and the older ones give the shorter height.',
    readings: { four: 'four cubits and a span', six: 'six cubits and a span' },
    witnesses: [
      { name: 'Septuagint (Greek)', date: 'translated 3rd–2nd c. BCE', ms: 'Its major manuscripts, such as Codex Vaticanus (4th c. CE)', reads: 'four', feet: '≈ 6 ft 9 in', year: -200 },
      { name: 'Dead Sea Scrolls', date: 'late 1st c. BCE', ms: '4QSamᵃ, from Qumran Cave 4', reads: 'four', feet: '≈ 6 ft 9 in', year: -50 },
      { name: 'Josephus', date: 'c. 93 CE', ms: 'Jewish Antiquities 6.171', reads: 'four', feet: '≈ 6 ft 9 in', year: 93 },
      { name: 'Masoretic Text (Hebrew)', date: '10th–11th c. CE', ms: 'Aleppo Codex (c. 930) · Leningrad Codex (1008)', reads: 'six', feet: '≈ 9 ft 9 in', year: 950 },
    ],
    says: [
      'Every witness older than the medieval Hebrew gives the shorter height. Many scholars think the number grew in copying, perhaps when a scribe’s eye caught the “six” of verse 7; few argue the reverse.',
      'For the shorter height: J. Daniel Hays, “Reconsidering the Height of Goliath,” JETS 48 (2005). For the taller: Clyde Billington, “Goliath and the Exodus Giants,” JETS 50 (2007), who argues the Greek translators converted the figure to a longer cubit.',
    ],
    bsb: 'The BSB, like most English Bibles, follows the Masoretic Text here: six cubits.',
  },
  {
    id: 'goliath-lxx',
    ref: ['1-samuel', 17],
    bands: [[12, 31], [41, 41], [50, 50], [55, 58]],
    title: 'A shorter story in the Greek',
    lede: 'The oldest manuscript of the Greek Septuagint, Codex Vaticanus, tells a shorter David-and-Goliath story. In this chapter it lacks verses 12–31, 41, 50 and 55–58, and part of 48; chapter 18 is shorter too. In all, the Hebrew story is about 40% longer.',
    witnesses: [
      { name: 'Septuagint (Greek)', date: 'translated 3rd–2nd c. BCE', ms: 'Codex Vaticanus (4th c. CE) and a group of related manuscripts', reads: 'short', year: -200 },
      { name: 'Josephus', date: 'c. 93 CE', ms: 'Jewish Antiquities 6', reads: 'short', note: 'Mostly follows the shorter story, but retells 17:12–31 in his own words.', year: 93 },
      { name: 'Masoretic Text (Hebrew)', date: '10th–11th c. CE', ms: 'Aleppo Codex (c. 930) · Leningrad Codex (1008)', reads: 'long', year: 950 },
    ],
    says: [
      'The extra verses tell a second introduction of David: he arrives with food for his brothers (17:12–31), and after the fight Saul asks who he is (17:55–58), though David already served Saul in 16:21.',
      'Emanuel Tov and Johan Lust read the Hebrew as two versions woven together, with the Greek translating the earlier, shorter one. Dominique Barthélemy and D. W. Gooding argued the reverse: that the Greek, or the Hebrew it translated, cut the story to smooth out these tensions. The debate is set out in Barthélemy, Gooding, Lust and Tov, The Story of David and Goliath (1986).',
    ],
    bsb: 'The BSB translates the longer Hebrew text, as English Bibles do.',
  },
];

export const READING_COLOR = { four: 'var(--tool-text)', six: 'var(--warn)', short: 'var(--tool-text)', long: 'var(--warn)' };

export const traditionById = (id) => TRADITIONS.find((t) => t.id === id);

// The notes for a chapter: word notes by "verse:wordIndex", and bands as { id, from, to }.
export function traditionsIn(slug, chapter) {
  const words = new Map();
  const bands = [];
  for (const t of TRADITIONS) {
    if (t.ref[0] !== slug || t.ref[1] !== chapter) continue;
    for (const w of t.words ?? []) words.set(`${t.ref[2]}:${w}`, t);
    for (const [from, to] of t.bands ?? []) bands.push({ id: t.id, from, to });
  }
  return { words, bands };
}
