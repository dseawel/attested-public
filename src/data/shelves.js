// The book picker's shelves: both testaments in Bible order, broken into the sections readers know.
// OT books other than those in OT_BOOKS have no chapters yet: they show, dimmed, as "coming".
// `kind` colors a shelf: the NT's match the timeline's cards (data/order.js), the OT's are its own family.

export const OT_SHELVES = [
  { label: 'Law', kind: 'law', books: ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'] },
  { label: 'History', kind: 'history', books: ['Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel', '1 Kings', '2 Kings', '1 Chronicles', '2 Chronicles', 'Ezra', 'Nehemiah', 'Esther'] },
  { label: 'Poetry and wisdom', kind: 'wisdom', books: ['Job', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Songs'] },
  { label: 'Prophets', kind: 'prophets', books: ['Isaiah', 'Jeremiah', 'Lamentations', 'Ezekiel', 'Daniel'] },
  { label: 'The Twelve', kind: 'prophets', books: ['Hosea', 'Joel', 'Amos', 'Obadiah', 'Jonah', 'Micah', 'Nahum', 'Habakkuk', 'Zephaniah', 'Haggai', 'Zechariah', 'Malachi'] },
];

export const NT_SHELVES = [
  { label: 'Gospels and Acts', kind: 'gospel', books: ['matthew', 'mark', 'luke', 'john', 'acts'] },
  { label: 'Paul’s letters', kind: 'paul', books: ['romans', '1-corinthians', '2-corinthians', 'galatians', 'philippians', '1-thessalonians', 'philemon'] },
  { label: 'Letters in Paul’s name', kind: 'pauline', books: ['ephesians', 'colossians', '2-thessalonians', '1-timothy', '2-timothy', 'titus'] },
  { label: 'Other letters and Revelation', kind: 'other', books: ['hebrews', 'james', '1-peter', '2-peter', '1-john', '2-john', '3-john', 'jude', 'revelation'] },
];

export const otSlug = (name) => name.toLowerCase().replace(/ /g, '-');

// Chapters in each Old Testament book, for the contents list (most aren't in the app yet).
export const OT_CHAPTERS = {
  Genesis: 50, Exodus: 40, Leviticus: 27, Numbers: 36, Deuteronomy: 34, Joshua: 24, Judges: 21, Ruth: 4,
  '1 Samuel': 31, '2 Samuel': 24, '1 Kings': 22, '2 Kings': 25, '1 Chronicles': 29, '2 Chronicles': 36, Ezra: 10,
  Nehemiah: 13, Esther: 10, Job: 42, Psalms: 150, Proverbs: 31, Ecclesiastes: 12, 'Song of Songs': 8, Isaiah: 66,
  Jeremiah: 52, Lamentations: 5, Ezekiel: 48, Daniel: 12, Hosea: 14, Joel: 3, Amos: 9, Obadiah: 1, Jonah: 4,
  Micah: 7, Nahum: 3, Habakkuk: 3, Zephaniah: 3, Haggai: 2, Zechariah: 14, Malachi: 4,
};
