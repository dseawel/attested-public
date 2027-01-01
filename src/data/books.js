// The 27 books of the New Testament, in canonical order.
// `slug` is used in links (#mark-1-2); `aliases` feed the reference search.
// AVAILABLE: books with verse data. AUDIO: books with narration.

export const BOOKS = [
  { slug: 'matthew', name: 'Matthew', chapters: 28, aliases: ['mt', 'matt', 'mat'] },
  { slug: 'mark', name: 'Mark', chapters: 16, aliases: ['mk', 'mrk', 'mar'] },
  { slug: 'luke', name: 'Luke', chapters: 24, aliases: ['lk', 'luk'] },
  { slug: 'john', name: 'John', chapters: 21, aliases: ['jn', 'jhn', 'joh'] },
  { slug: 'acts', name: 'Acts', chapters: 28, aliases: ['ac', 'act'] },
  { slug: 'romans', name: 'Romans', chapters: 16, aliases: ['rom', 'ro', 'rm'] },
  { slug: '1-corinthians', name: '1 Corinthians', chapters: 16, aliases: ['1 cor', '1co', '1 co'] },
  { slug: '2-corinthians', name: '2 Corinthians', chapters: 13, aliases: ['2 cor', '2co', '2 co'] },
  { slug: 'galatians', name: 'Galatians', chapters: 6, aliases: ['gal', 'ga'] },
  { slug: 'ephesians', name: 'Ephesians', chapters: 6, aliases: ['eph'] },
  { slug: 'philippians', name: 'Philippians', chapters: 4, aliases: ['phil', 'php', 'pp'] },
  { slug: 'colossians', name: 'Colossians', chapters: 4, aliases: ['col'] },
  { slug: '1-thessalonians', name: '1 Thessalonians', chapters: 5, aliases: ['1 thess', '1th', '1 th'] },
  { slug: '2-thessalonians', name: '2 Thessalonians', chapters: 3, aliases: ['2 thess', '2th', '2 th'] },
  { slug: '1-timothy', name: '1 Timothy', chapters: 6, aliases: ['1 tim', '1ti', '1 ti'] },
  { slug: '2-timothy', name: '2 Timothy', chapters: 4, aliases: ['2 tim', '2ti', '2 ti'] },
  { slug: 'titus', name: 'Titus', chapters: 3, aliases: ['tit'] },
  { slug: 'philemon', name: 'Philemon', chapters: 1, aliases: ['phlm', 'phm', 'philem'] },
  { slug: 'hebrews', name: 'Hebrews', chapters: 13, aliases: ['heb'] },
  { slug: 'james', name: 'James', chapters: 5, aliases: ['jas', 'jm'] },
  { slug: '1-peter', name: '1 Peter', chapters: 5, aliases: ['1 pet', '1pe', '1 pe', '1pt'] },
  { slug: '2-peter', name: '2 Peter', chapters: 3, aliases: ['2 pet', '2pe', '2 pe', '2pt'] },
  { slug: '1-john', name: '1 John', chapters: 5, aliases: ['1 jn', '1jn', '1 jo'] },
  { slug: '2-john', name: '2 John', chapters: 1, aliases: ['2 jn', '2jn', '2 jo'] },
  { slug: '3-john', name: '3 John', chapters: 1, aliases: ['3 jn', '3jn', '3 jo'] },
  { slug: 'jude', name: 'Jude', chapters: 1, aliases: ['jud', 'jd'] },
  { slug: 'revelation', name: 'Revelation', chapters: 22, aliases: ['rev', 're', 'rv', 'apocalypse'] },
];

// The 39 books of the Old Testament (the Protestant canon), in order. `testament: 'ot'` marks a book the
// NT-only parts (timeline, written order, stats, Gospel Parallels) leave out.
export const OT_BOOKS = [
  { slug: 'genesis', name: 'Genesis', chapters: 50, testament: 'ot', aliases: ['gen',  'ge',  'gn'] },
  { slug: 'exodus', name: 'Exodus', chapters: 40, testament: 'ot', aliases: ['ex',  'exo',  'exod'] },
  { slug: 'leviticus', name: 'Leviticus', chapters: 27, testament: 'ot', aliases: ['lev',  'le',  'lv'] },
  { slug: 'numbers', name: 'Numbers', chapters: 36, testament: 'ot', aliases: ['num',  'nu',  'nm',  'nb'] },
  { slug: 'deuteronomy', name: 'Deuteronomy', chapters: 34, testament: 'ot', aliases: ['deut',  'deu',  'dt'] },
  { slug: 'joshua', name: 'Joshua', chapters: 24, testament: 'ot', aliases: ['josh',  'jos',  'jsh'] },
  { slug: 'judges', name: 'Judges', chapters: 21, testament: 'ot', aliases: ['judg',  'jdg',  'jg',  'jdgs'] },
  { slug: 'ruth', name: 'Ruth', chapters: 4, testament: 'ot', aliases: ['ru',  'rth'] },
  { slug: '1-samuel', name: '1 Samuel', chapters: 31, testament: 'ot', aliases: ['1 sam',  '1sa',  '1 sa',  '1sm',  '1 samuel'] },
  { slug: '2-samuel', name: '2 Samuel', chapters: 24, testament: 'ot', aliases: ['2 sam',  '2sa',  '2 sa',  '2sm'] },
  { slug: '1-kings', name: '1 Kings', chapters: 22, testament: 'ot', aliases: ['1 kgs',  '1ki',  '1 ki',  '1kgs',  '1 kin'] },
  { slug: '2-kings', name: '2 Kings', chapters: 25, testament: 'ot', aliases: ['2 kgs',  '2ki',  '2 ki',  '2kgs',  '2 kin'] },
  { slug: '1-chronicles', name: '1 Chronicles', chapters: 29, testament: 'ot', aliases: ['1 chr',  '1ch',  '1 ch',  '1 chron'] },
  { slug: '2-chronicles', name: '2 Chronicles', chapters: 36, testament: 'ot', aliases: ['2 chr',  '2ch',  '2 ch',  '2 chron'] },
  { slug: 'ezra', name: 'Ezra', chapters: 10, testament: 'ot', aliases: ['ezr'] },
  { slug: 'nehemiah', name: 'Nehemiah', chapters: 13, testament: 'ot', aliases: ['neh',  'ne'] },
  { slug: 'esther', name: 'Esther', chapters: 10, testament: 'ot', aliases: ['est',  'esth',  'es'] },
  { slug: 'job', name: 'Job', chapters: 42, testament: 'ot', aliases: ['jb'] },
  { slug: 'psalms', name: 'Psalms', chapters: 150, testament: 'ot', aliases: ['ps',  'psa',  'psalm',  'pss',  'psm'] },
  { slug: 'proverbs', name: 'Proverbs', chapters: 31, testament: 'ot', aliases: ['prov',  'pro',  'prv',  'pr'] },
  { slug: 'ecclesiastes', name: 'Ecclesiastes', chapters: 12, testament: 'ot', aliases: ['eccl',  'ecc',  'ec',  'qoh',  'qoheleth'] },
  { slug: 'song-of-songs', name: 'Song of Songs', chapters: 8, testament: 'ot', aliases: ['song',  'sos',  'sng',  'song of solomon',  'canticles',  'sg'] },
  { slug: 'isaiah', name: 'Isaiah', chapters: 66, testament: 'ot', aliases: ['isa',  'is'] },
  { slug: 'jeremiah', name: 'Jeremiah', chapters: 52, testament: 'ot', aliases: ['jer',  'je',  'jr'] },
  { slug: 'lamentations', name: 'Lamentations', chapters: 5, testament: 'ot', aliases: ['lam',  'la'] },
  { slug: 'ezekiel', name: 'Ezekiel', chapters: 48, testament: 'ot', aliases: ['ezek',  'eze',  'ezk'] },
  { slug: 'daniel', name: 'Daniel', chapters: 12, testament: 'ot', aliases: ['dan',  'da',  'dn'] },
  { slug: 'hosea', name: 'Hosea', chapters: 14, testament: 'ot', aliases: ['hos',  'ho'] },
  { slug: 'joel', name: 'Joel', chapters: 3, testament: 'ot', aliases: ['jl',  'joe'] },
  { slug: 'amos', name: 'Amos', chapters: 9, testament: 'ot', aliases: ['am',  'amo'] },
  { slug: 'obadiah', name: 'Obadiah', chapters: 1, testament: 'ot', aliases: ['obad',  'ob',  'oba'] },
  { slug: 'jonah', name: 'Jonah', chapters: 4, testament: 'ot', aliases: ['jon',  'jnh'] },
  { slug: 'micah', name: 'Micah', chapters: 7, testament: 'ot', aliases: ['mic',  'mi'] },
  { slug: 'nahum', name: 'Nahum', chapters: 3, testament: 'ot', aliases: ['nah',  'na'] },
  { slug: 'habakkuk', name: 'Habakkuk', chapters: 3, testament: 'ot', aliases: ['hab',  'hb'] },
  { slug: 'zephaniah', name: 'Zephaniah', chapters: 3, testament: 'ot', aliases: ['zeph',  'zep',  'zp'] },
  { slug: 'haggai', name: 'Haggai', chapters: 2, testament: 'ot', aliases: ['hag',  'hg'] },
  { slug: 'zechariah', name: 'Zechariah', chapters: 14, testament: 'ot', aliases: ['zech',  'zec',  'zc'] },
  { slug: 'malachi', name: 'Malachi', chapters: 4, testament: 'ot', aliases: ['mal',  'ml'] },
];
export const ALL_BOOKS = [...OT_BOOKS, ...BOOKS];
export const isOT = (book) => book?.testament === 'ot';

// A preview build (VITE_PREVIEW=1), for hosts that cap the number of files, offers only some Old Testament chapters.
// The real site is never built this way.
const PREVIEW = import.meta.env?.VITE_PREVIEW === '1'; // import.meta.env exists only under Vite (not in the prerender script)
export const PREVIEW_OT = { genesis: Array.from({ length: 50 }, (_, i) => i + 1), exodus: Array.from({ length: 40 }, (_, i) => i + 1), leviticus: Array.from({ length: 27 }, (_, i) => i + 1), numbers: Array.from({ length: 36 }, (_, i) => i + 1), deuteronomy: Array.from({ length: 34 }, (_, i) => i + 1), joshua: Array.from({ length: 24 }, (_, i) => i + 1), '1-samuel': [17, 31], '2-samuel': [1, 21, 24], '1-chronicles': [10, 20, 21] };
if (PREVIEW) for (const [slug, only] of Object.entries(PREVIEW_OT)) OT_BOOKS.find((b) => b.slug === slug).only = only;
export const AVAILABLE = new Set(ALL_BOOKS.filter((b) => !PREVIEW || !isOT(b) || b.only).map((b) => b.slug));

// Audio: every chapter of both testaments. The New Testament's files ship with the site (public/audio); the Old
// Testament's, about 1.2 GB, live in the R2 bucket behind audio.attested.study (scripts/ot-audio.sh).
export const AUDIO = new Set(ALL_BOOKS.map((b) => b.slug));
export const OT_AUDIO_BASE = 'https://audio.attested.study/';
// Other writings' audio (computer-read, scripts/library/tts.py) lives on the same server, under library/.
export const LIB_AUDIO_BASE = `${OT_AUDIO_BASE}library/`;
// The background sounds under the reading.
export const AMBIENCE_BASE = `${OT_AUDIO_BASE}ambience/`;
export const hasAudioFor = (book) => !!book && AUDIO.has(book.slug);
export const audioSrc = (book, chapter) => `${isOT(book) ? OT_AUDIO_BASE : './audio/'}${book.slug}-${String(chapter).padStart(2, '0')}.mp3`;

// Book titles as the Greek manuscripts give them (the inscriptions printed in NA28).
const GREEK = {
  matthew: 'Κατὰ Μαθθαῖον', mark: 'Κατὰ Μᾶρκον', luke: 'Κατὰ Λουκᾶν', john: 'Κατὰ Ἰωάννην',
  acts: 'Πράξεις Ἀποστόλων', romans: 'Πρὸς Ῥωμαίους',
  '1-corinthians': 'Πρὸς Κορινθίους Αʹ', '2-corinthians': 'Πρὸς Κορινθίους Βʹ',
  galatians: 'Πρὸς Γαλάτας', ephesians: 'Πρὸς Ἐφεσίους', philippians: 'Πρὸς Φιλιππησίους',
  colossians: 'Πρὸς Κολοσσαεῖς', '1-thessalonians': 'Πρὸς Θεσσαλονικεῖς Αʹ', '2-thessalonians': 'Πρὸς Θεσσαλονικεῖς Βʹ',
  '1-timothy': 'Πρὸς Τιμόθεον Αʹ', '2-timothy': 'Πρὸς Τιμόθεον Βʹ', titus: 'Πρὸς Τίτον', philemon: 'Πρὸς Φιλήμονα',
  hebrews: 'Πρὸς Ἑβραίους', james: 'Ἰακώβου', '1-peter': 'Πέτρου Αʹ', '2-peter': 'Πέτρου Βʹ',
  '1-john': 'Ἰωάννου Αʹ', '2-john': 'Ἰωάννου Βʹ', '3-john': 'Ἰωάννου Γʹ', jude: 'Ἰούδα',
  revelation: 'Ἀποκάλυψις Ἰωάννου',
};
// Full traditional names ("Gospel of Mark"), for page titles; scripts/prerender.mjs has the same list.
const FULL = {
  matthew: 'Gospel of Matthew', mark: 'Gospel of Mark', luke: 'Gospel of Luke', john: 'Gospel of John',
  acts: 'Acts of the Apostles', romans: 'Letter to the Romans',
  '1-corinthians': 'First Letter to the Corinthians', '2-corinthians': 'Second Letter to the Corinthians',
  galatians: 'Letter to the Galatians', ephesians: 'Letter to the Ephesians', philippians: 'Letter to the Philippians',
  colossians: 'Letter to the Colossians', '1-thessalonians': 'First Letter to the Thessalonians',
  '2-thessalonians': 'Second Letter to the Thessalonians', '1-timothy': 'First Letter to Timothy',
  '2-timothy': 'Second Letter to Timothy', titus: 'Letter to Titus', philemon: 'Letter to Philemon',
  hebrews: 'Letter to the Hebrews', james: 'Letter of James', '1-peter': 'First Letter of Peter',
  '2-peter': 'Second Letter of Peter', '1-john': 'First Letter of John', '2-john': 'Second Letter of John',
  '3-john': 'Third Letter of John', jude: 'Letter of Jude', revelation: 'Book of Revelation',
};
export const fullName = (book) => FULL[book.slug] ?? book.name;

export const greekName = (book) => GREEK[book.slug] ?? book.name;

// "Mark 4", but just "Jude" for a one-chapter book; verses likewise ("Mark 4:3", "Jude 3").
export const chapterLabel = (book, chapter, name = book.name) => (book.chapters === 1 ? name : `${name} ${chapter}`);
export const verseLabel = (book, chapter, verse, name = book.name) => (book.chapters === 1 ? `${name} ${verse}` : `${name} ${chapter}:${verse}`);

// Short forms for names too long for a phone's header and chapter buttons (over 8 letters).
const SHORT = {
  '1-corinthians': '1 Cor', '2-corinthians': '2 Cor', galatians: 'Gal', ephesians: 'Eph', philippians: 'Phil',
  colossians: 'Col', '1-thessalonians': '1 Thess', '2-thessalonians': '2 Thess', '1-timothy': '1 Tim', '2-timothy': '2 Tim',
  revelation: 'Rev',
};
export const shortName = (book) => SHORT[book.slug] ?? null;

export const bookBySlug = (slug) => ALL_BOOKS.find((b) => b.slug === slug);
