// Other writings: books outside the Protestant Bible, on shelves named for what happened to them. Around the Old
// Testament: books some Bibles include today, and Jewish writings read alongside the Bible. Around the New: books
// read in the early church, and other gospels and acts (some buried and found again); `nh` marks the ones from the
// Nag Hammadi jar, listed in full in src/data/nagHammadi.js. `hidden` shelves and books
// (the harmony, the canon lists, Papias) aren't books anyone read as scripture: they stay readable at their
// addresses but aren't listed. `ready` books open in the reader (public/data/library/<slug>.json); the rest are listed,
// faded, as coming. `head`: a small heading over the books from there on (which Bibles have them). `n` is the number of chapters (or sayings) where it's settled; `date`, a rough date for those ready.
export const SHELVES = [
  {
    id: 'bibles', side: 'ot', name: 'In some Bibles today', term: 'the Deuterocanon',
    note: 'In Catholic and Orthodox Bibles; Protestants call them the Apocrypha.',
    books: [
      { slug: 'tobit', head: 'Catholic and Orthodox Bibles', name: 'Tobit', n: 14, ready: true, date: 'about 200 BCE' }, { slug: 'judith', name: 'Judith', n: 16, ready: true, date: 'about 100 BCE' },
      { slug: 'greek-esther', name: 'Esther (Greek)', n: 10, ready: true, date: '100s BCE' }, { slug: 'wisdom', name: 'Wisdom of Solomon', n: 19, ready: true, date: '100s–1 BCE' },
      { slug: 'sirach', name: 'Sirach', n: 51, ready: true, date: 'about 180 BCE' }, { slug: 'baruch', name: 'Baruch', n: 6, ready: true, date: '100s BCE' },
      { slug: 'greek-daniel', name: 'Daniel (Greek additions)', n: 3, ready: true, date: '100s BCE' }, { slug: '1-maccabees', name: '1 Maccabees', n: 16, ready: true, date: 'about 100 BCE' },
      { slug: '2-maccabees', name: '2 Maccabees', n: 15, ready: true, date: 'about 120 BCE' }, { slug: '1-esdras', head: 'Orthodox Bibles', name: '1 Esdras', n: 9, ready: true, date: '100s BCE' },
      { slug: 'prayer-of-manasseh', name: 'Prayer of Manasseh', n: 1, ready: true, date: '100s–1 BCE' }, { slug: 'psalm-151', name: 'Psalm 151', n: 1, ready: true, date: 'before 100 BCE' },
      { slug: '3-maccabees', name: '3 Maccabees', n: 7, ready: true, date: 'about 50 BCE' }, { slug: '4-maccabees', name: '4 Maccabees', n: 18, ready: true, date: 'about 50 CE' },
      { slug: '2-esdras', head: 'Slavonic Bibles and the Vulgate’s appendix', name: '2 Esdras', n: 16, ready: true, date: 'about 100 CE' },
    ],
  },
  {
    id: 'jewish', side: 'ot', name: 'Other Jewish books', term: 'Pseudepigrapha',
    note: '1 Enoch and Jubilees are in the Ethiopian Bible.',
    books: [
      { slug: '1-enoch', name: '1 Enoch', n: 108, ready: true, date: '300s–1 BCE' }, { slug: 'jubilees', name: 'Jubilees', n: 50, ready: true, date: 'about 150 BCE' },
      { slug: 'psalms-of-solomon', name: 'Psalms of Solomon', n: 18, ready: true, date: 'about 50 BCE' }, { slug: 'ascension-of-isaiah', name: 'Ascension of Isaiah', n: 11, ready: true, date: '100s' },
    ],
  },
  {
    id: 'church', side: 'nt', name: 'Read in the early church', term: 'Apostolic Fathers',
    books: [
      { slug: 'didache', name: 'Didache', n: 16, ready: true, date: 'about 100' },
      { slug: '1-clement', name: '1 Clement', n: 65, ready: true, date: 'about 96' }, { slug: '2-clement', name: '2 Clement', n: 20, ready: true, date: 'about 140' },
      { slug: 'ignatius', name: 'Letters of Ignatius', n: 7, ready: true, date: 'about 110' }, { slug: 'polycarp', name: 'Polycarp to the Philippians', n: 14, ready: true, date: 'about 110–140' },
      { slug: 'martyrdom-of-polycarp', name: 'Martyrdom of Polycarp', n: 22, ready: true, date: 'about 160' }, { slug: 'barnabas', name: 'Epistle of Barnabas', n: 21, ready: true, date: 'about 130' },
      { slug: 'hermas', name: 'Shepherd of Hermas', n: 27, ready: true, date: '100–150' }, { slug: 'diognetus', name: 'Epistle to Diognetus', n: 12, ready: true, date: '150–200' },
      { slug: 'laodiceans', name: 'Letter to the Laodiceans', n: 1, ready: true, date: '100s–300s' },
      { slug: 'papias', name: 'Papias (fragments)', n: 1, ready: true, date: 'about 110–130', hidden: true },
    ],
  },
  {
    id: 'gospels', side: 'nt', name: 'Other gospels and acts', term: 'New Testament apocrypha', more: true,
    note: 'NH: found at Nag Hammadi in 1945. Often called “Gnostic”, a label many scholars now question.',
    books: [
      { slug: 'gospel-of-peter', name: 'Gospel of Peter', n: 1, ready: true, date: '100s' },
      { slug: 'gospel-of-thomas', name: 'Gospel of Thomas', n: 114, unit: 'sayings', ready: true, date: 'debated: 50–150', nh: true },
      { slug: 'gospel-of-mary', name: 'Gospel of Mary', n: 1, ready: true, date: '100s' },
      { slug: 'gospel-of-philip', name: 'Gospel of Philip', n: 1, ready: true, date: '200s', nh: true },
      { slug: 'gospel-of-truth', name: 'Gospel of Truth', n: 1, ready: true, date: '140–180', nh: true },
      { slug: 'gospel-of-judas', name: 'Gospel of Judas', n: 1, ready: true, date: 'about 150' },
      { slug: 'protevangelium', name: 'Protevangelium of James', n: 1, ready: true, date: 'about 150' },
      { slug: 'infancy-thomas', name: 'Infancy Gospel of Thomas', n: 1, ready: true, date: '100s' }, { slug: 'paul-and-thecla', name: 'Acts of Paul and Thecla', n: 1, ready: true, date: 'about 160–190' },
      { slug: '3-corinthians', name: '3 Corinthians', n: 3, ready: true, date: 'about 160–190' },
    ],
  },
  {
    id: 'lists', side: 'nt', hidden: true, name: 'A harmony and the canon lists', term: '',
    books: [
      { slug: 'diatessaron', name: 'Diatessaron', n: 55, ready: true, date: 'about 170' }, { slug: 'muratorian', name: 'Muratorian Fragment', n: 1, ready: true, date: '100s or 300s' },
      { slug: 'athanasius-39', name: 'Athanasius, Festal Letter 39', n: 1, ready: true, date: '367' },
    ],
  },
  {
    // The rest of the Nag Hammadi texts in Attested: in the books menu, after the shelves (src/data/nagHammadi.js).
    id: 'nhlib', side: 'nt', hidden: true, name: 'Nag Hammadi library', term: '',
    books: [
      { slug: 'secret-book-of-john', name: 'Secret Book of John', n: 21, ready: true, date: 'before 180', nh: true },
      { slug: 'secret-book-of-james', name: 'Secret Book of James', n: 11, ready: true, date: '100s', nh: true },
      { slug: 'book-of-thomas', name: 'Book of Thomas', n: 6, ready: true, date: 'about 200–250', nh: true },
      { slug: 'dialogue-of-the-savior', name: 'Dialogue of the Savior', n: 15, ready: true, date: '100s', nh: true },
      { slug: 'thunder-perfect-mind', name: 'Thunder, Perfect Mind', n: 11, ready: true, date: 'before 350', nh: true },
      { slug: 'treatise-on-the-resurrection', name: 'Treatise on the Resurrection', n: 11, ready: true, date: 'late 100s', nh: true },
      { slug: 'reality-of-the-rulers', name: 'Reality of the Rulers', n: 10, ready: true, date: '200s', nh: true },
      { slug: 'origin-of-the-world', name: 'On the Origin of the World', n: 28, ready: true, date: 'about 300', nh: true },
      { slug: 'coptic-apocalypse-of-peter', name: 'Apocalypse of Peter (Coptic)', n: 13, ready: true, date: '200s', nh: true },
      { slug: 'first-apocalypse-of-james', name: 'First Apocalypse of James', n: 14, ready: true, date: '100s–200s', nh: true },
      { slug: 'sophia-of-jesus-christ', name: 'Sophia of Jesus Christ', n: 11, ready: true, date: '100s', nh: true },
      { slug: 'eugnostos', name: 'Eugnostos', n: 12, ready: true, date: '100s or earlier', nh: true },
      { slug: 'teachings-of-silvanus', name: 'Teachings of Silvanus', n: 21, ready: true, date: 'about 200–300', nh: true },
      { slug: 'letter-of-peter-to-philip', name: 'Letter of Peter to Philip', n: 8, ready: true, date: 'about 200', nh: true },
      { slug: 'three-steles-of-seth', name: 'Three Steles of Seth', n: 10, ready: true, date: '200s', nh: true },
    ],
  },
];

export const LIBRARY = SHELVES.flatMap((s) => s.books.map((b) => ({ ...b, shelf: s.id, shelfName: s.name, side: s.side })));
export const libBySlug = (slug) => LIBRARY.find((b) => b.slug === slug) ?? null;
export const READY = LIBRARY.filter((b) => b.ready);
// The shelves as listed: hidden shelves and books left out.
export const SHOWN = SHELVES.filter((s) => !s.hidden).map((s) => ({ ...s, books: s.books.filter((b) => !b.hidden) }));

// What each ready book is, and what survives of it: the band under its title.
export const ABOUT = {
  '1-enoch': {
    status: 'In the Bible of the Ethiopian Orthodox Church. The letter of Jude quotes it (Jude 14–15, from 1 Enoch 1:9).',
    survives: 'Complete only in Ge’ez (Ethiopic); Aramaic pieces of most of it, though not the Parables (chapters 37–71), among the Dead Sea Scrolls; large parts in Greek.',
    original: 'Aramaic',
  },
  jubilees: {
    status: 'In the Bible of the Ethiopian Orthodox Church: Genesis and the start of Exodus retold, as an angel dictates it to Moses, dated by fifty-year jubilees.',
    survives: 'Complete only in Ge’ez; Hebrew pieces of about fifteen copies among the Dead Sea Scrolls; parts in Latin, and quotations in Greek.',
    original: 'Hebrew',
  },
  diatessaron: {
    status: 'Tatian wove the four Gospels into one story around 170. Syriac-speaking churches read it in place of the four until bishops replaced it in the 400s.',
    survives: 'No copy in its first language, Syriac or Greek; this Arabic translation, a Persian one, Latin reworkings such as Codex Fuldensis (546), Ephrem’s commentary, and a scrap of Greek from Dura-Europos (200s).',
    original: 'Syriac or Greek',
  },
  laodiceans: {
    status: 'Written for the letter from Laodicea that Colossians 4:16 mentions. Never in the official lists, yet copied in many Latin Bibles for a thousand years.',
    survives: 'Latin only; the oldest copy is in Codex Fuldensis, written in 546.',
    original: 'Latin, perhaps from Greek',
  },
  papias: {
    status: 'Papias, bishop of Hierapolis, collected what “the elders” said about Jesus and the apostles. His five books are lost; these quotations include the oldest statements on who wrote Mark and Matthew.',
    survives: 'Quotations in Irenaeus, Eusebius and later writers.',
    original: 'Greek',
  },
  'athanasius-39': {
    status: 'Not Scripture but a ruling on it: the bishop of Alexandria’s Easter letter for 367, the first surviving list of exactly today’s 27 New Testament books. It sets the Didache and the Shepherd of Hermas apart, for new believers to read.',
    survives: 'Parts in Greek, quoted in later church collections; more of the letter in Coptic.',
    original: 'Greek',
  },
  'paul-and-thecla': {
    status: 'An episode of the Acts of Paul. Around 200 Tertullian wrote that an elder in Asia made it up “out of love for Paul” and lost his post; Thecla became one of the most honoured saints of the early church.',
    survives: 'Greek, complete in many manuscripts; part of a Coptic copy of the Acts of Paul (500s); Latin, Syriac, Armenian and other translations.',
    original: 'Greek',
  },
  '3-corinthians': {
    status: 'Part of the Acts of Paul. Read as Scripture for a time in the Syriac church, and for centuries in the Armenian Bible.',
    survives: 'Greek in a papyrus from the 200s (Bodmer X); Coptic, Latin and Armenian translations.',
    original: 'Greek',
  },
  'ascension-of-isaiah': {
    status: 'A Jewish story of Isaiah’s death, sawn in two under King Manasseh, joined to a Christian vision of Christ coming down through the seven heavens. In no Bible.',
    survives: 'Complete only in Ethiopic; parts in Greek, Coptic, Latin and Slavonic.',
    original: 'Greek',
  },
  muratorian: {
    status: 'Not a book of the Bible but a list of one: the oldest surviving list of New Testament books, with notes on which to read in church.',
    survives: 'One Latin copy from the 700s, found in the Ambrosian Library in Milan and published by Ludovico Muratori in 1740. Its first page is lost.',
    original: 'Latin, perhaps from Greek',
  },
  'psalms-of-solomon': {
    status: 'Eighteen Jewish psalms written after the Roman general Pompey took Jerusalem in 63 BCE. Listed at the end of the table of contents of Codex Alexandrinus, though its pages are lost; in no Bible today.',
    survives: 'Greek, in about a dozen medieval manuscripts, and a Syriac translation. The original was probably Hebrew.',
    original: 'Hebrew',
  },
  'gospel-of-mary': {
    status: 'In no Bible. Unknown until a Coptic book bought in Cairo in 1896 was published in 1955.',
    survives: 'One Coptic copy in the Berlin Codex (400s), missing pages 1–6 and 11–14; two small Greek fragments from the 200s.',
    original: 'Greek',
  },
  'gospel-of-judas': {
    status: 'In no Bible. Irenaeus attacked a Gospel of Judas around 180; this copy surfaced in the 1970s and was published in 2006.',
    survives: 'One Coptic copy in Codex Tchacos (300s), badly damaged while it passed between dealers.',
    original: 'Greek',
  },
  'gospel-of-philip': {
    status: 'In no Bible. Buried in Egypt in the 300s; found at Nag Hammadi in 1945.',
    survives: 'One Coptic copy in Nag Hammadi Codex II (300s), with holes in its pages.',
    original: 'Greek',
  },
  'gospel-of-truth': {
    status: 'In no Bible. Irenaeus says the followers of Valentinus had a “Gospel of Truth”; this may be it, perhaps by Valentinus himself.',
    survives: 'Coptic, complete in Nag Hammadi Codex I and in pieces in Codex XII (300s).',
    original: 'Greek',
  },
  'secret-book-of-john': {
    status: 'In no Bible. Around 180 Irenaeus summarized a teaching much like its creation story (Against Heresies 1.29). The risen Jesus explains to John how the world was made and how souls are saved.',
    survives: 'Coptic, four copies: Nag Hammadi Codices II, III and IV, and the Berlin Codex (all 300s–400s). This is Codex II, the longer version.',
    original: 'Greek',
  },
  'secret-book-of-james': {
    status: 'In no Bible. A letter in which James says he wrote down what the risen Jesus taught him and Peter before he went up to heaven.',
    survives: 'One Coptic copy, in Nag Hammadi Codex I (300s).',
    original: 'Greek',
  },
  'book-of-thomas': {
    status: 'In no Bible. A dialogue between the risen Jesus and Judas Thomas, said to be written down by Mathaias; it warns hard against the body and its desires.',
    survives: 'One Coptic copy, in Nag Hammadi Codex II (300s), the same book as the Gospel of Thomas.',
    original: 'Greek',
  },
  'dialogue-of-the-savior': {
    status: 'In no Bible. The Savior answers questions from Judas, Matthew and Mary; some sayings are close to ones in Thomas and the Gospels.',
    survives: 'One Coptic copy, in Nag Hammadi Codex III (300s), badly damaged.',
    original: 'Greek',
  },
  'thunder-perfect-mind': {
    status: 'In no Bible. A poem of paradoxes in a woman’s voice (“I am the first and the last”). It names no Jesus and no God of Israel, and scholars disagree on who the speaker is.',
    survives: 'One Coptic copy, in Nag Hammadi Codex VI (300s).',
    original: 'Greek',
  },
  'treatise-on-the-resurrection': {
    status: 'In no Bible. A teacher’s letter to Rheginos: believers have already risen with Christ, and will leave the body behind. Often linked with the followers of Valentinus.',
    survives: 'One Coptic copy, in Nag Hammadi Codex I (300s).',
    original: 'Greek',
  },
  'reality-of-the-rulers': {
    status: 'In no Bible. Genesis 1–6 retold, with the world’s rulers as blind, arrogant powers; it opens by quoting Paul (Ephesians 6:12). Also called the Hypostasis of the Archons.',
    survives: 'One Coptic copy, in Nag Hammadi Codex II (300s).',
    original: 'Greek',
  },
  'origin-of-the-world': {
    status: 'In no Bible. A long account of creation, written against the view that nothing came before chaos. It shares much with the Reality of the Rulers, beside it in Codex II.',
    survives: 'Coptic: nearly complete in Nag Hammadi Codex II and in part in Codex XIII (300s).',
    original: 'Greek',
  },
  'coptic-apocalypse-of-peter': {
    status: 'In no Bible, and not the Greek Apocalypse of Peter that some early lists name. Peter sees the living Jesus laughing above the cross while another is nailed to it.',
    survives: 'One Coptic copy, in Nag Hammadi Codex VII (300s).',
    original: 'Greek',
  },
  'first-apocalypse-of-james': {
    status: 'In no Bible. Jesus prepares James, his brother, for martyrdom and teaches him what to answer the powers that question the soul as it rises.',
    survives: 'Coptic: Nag Hammadi Codex V (300s), and a second copy in Codex Tchacos, published in 2006. This is Codex V.',
    original: 'Greek',
  },
  'sophia-of-jesus-christ': {
    status: 'In no Bible. The risen Jesus appears on a mountain in Galilee to twelve disciples and seven women and answers their questions about the unseen world. Much of it retells Eugnostos as his teaching.',
    survives: 'Coptic: Nag Hammadi Codex III and the Berlin Codex (both 300s–400s), and a Greek fragment from Oxyrhynchus (about 300). Here the opening follows Codex III and the rest the Berlin Codex.',
    original: 'Greek',
  },
  eugnostos: {
    status: 'In no Bible. A letter of a teacher to his students about the unknowable God and the heavenly beings that come from him, with no Christian names in it.',
    survives: 'Coptic: Nag Hammadi Codices III and V (300s). This is Codex III; two of its pages are lost.',
    original: 'Greek',
  },
  'teachings-of-silvanus': {
    status: 'In no Bible. Wisdom sayings of a father to his son, close to Proverbs and to Alexandrian Christian teachers; nothing Gnostic in it. A part of it is also found in a later work credited to Antony.',
    survives: 'Coptic: Nag Hammadi Codex VII (300s).',
    original: 'Greek',
  },
  'letter-of-peter-to-philip': {
    status: 'In no Bible. Peter calls Philip back to the apostles; on the Mount of Olives the risen Jesus, as a voice from a light, answers their questions, and they go out to preach.',
    survives: 'Coptic: Nag Hammadi Codex VIII (300s), and a second copy in Codex Tchacos, published in 2006. This is Codex VIII.',
    original: 'Greek',
  },
  'three-steles-of-seth': {
    status: 'In no Bible. Hymns said to be carved on three pillars by Seth, son of Adam, and found by one Dositheos: praise that rises to the Father in three steps, and comes down again.',
    survives: 'Coptic: Nag Hammadi Codex VII (300s).',
    original: 'Greek',
  },
  'gospel-of-peter': {
    status: 'In no Bible. Around 200 a bishop, Serapion, first let a church read it, then forbade it (Eusebius, Church History 6.12).',
    survives: 'A Greek fragment of the death and resurrection, copied around 600–800 and found in a monk’s grave at Akhmim, Egypt, in 1886–87.',
    original: 'Greek',
  },
  protevangelium: {
    status: 'In no Bible, yet the source of much that churches teach about Mary: her parents Joachim and Anne, her childhood in the Temple. Loved in the East; condemned in the West around 500.',
    survives: 'Greek, in well over a hundred manuscripts; the oldest, Papyrus Bodmer V, from the 200s or 300s, has the shorter version of chapters 18–21 given at the end.',
    original: 'Greek',
  },
  'infancy-thomas': {
    status: 'In no Bible. Stories of Jesus as a boy, from five to twelve, told and retold for centuries.',
    survives: 'Greek, in manuscripts of different lengths, the oldest complete one from the 1000s; early Latin, Syriac and other translations.',
    original: 'Greek',
  },
  '1-clement': {
    status: 'A letter from the church in Rome to the church in Corinth. Read aloud in Corinth around 170, and copied after Revelation in Codex Alexandrinus (400s); never in the New Testament.',
    survives: 'Greek, in Codex Alexandrinus (a page missing) and complete in the same 1056 manuscript as the Didache; old Latin, Syriac and Coptic translations.',
    original: 'Greek',
  },
  '2-clement': {
    status: 'Not a letter and not by Clement: the oldest Christian sermon to survive outside the New Testament. Copied after 1 Clement in Codex Alexandrinus.',
    survives: 'Greek, incomplete in Codex Alexandrinus and complete in the 1056 manuscript; a Syriac translation.',
    original: 'Greek',
  },
  ignatius: {
    status: 'Seven letters by the bishop of Antioch, written on his way to execution in Rome. Read widely; never in the New Testament.',
    survives: 'Greek, beside a later, expanded set of thirteen letters and a shorter Syriac set; which is original was argued over for centuries, and most scholars now accept these seven.',
    original: 'Greek',
  },
  polycarp: {
    status: 'A letter from the bishop of Smyrna, who had known people who knew the apostles. Never in the New Testament.',
    survives: 'Greek manuscripts that break off in chapter 9; chapters 10–14 only in Latin, with 9 and 13 quoted in Greek by Eusebius.',
    original: 'Greek',
  },
  'martyrdom-of-polycarp': {
    status: 'A letter from the church in Smyrna telling of Polycarp’s death: the oldest account of a Christian martyr outside the New Testament.',
    survives: 'Greek manuscripts, and most of it quoted by Eusebius; a Latin translation.',
    original: 'Greek',
  },
  barnabas: {
    status: 'Copied after Revelation in Codex Sinaiticus (300s), and quoted as Scripture by Clement of Alexandria; Eusebius called it spurious.',
    survives: 'Greek, complete in Codex Sinaiticus and the 1056 manuscript; an old Latin translation of chapters 1–17.',
    original: 'Greek',
  },
  hermas: {
    status: 'Among the most-read Christian books of the 100s and 200s: in Codex Sinaiticus after Barnabas; the Muratorian list allows it in private, not in church; Athanasius commends it to new believers.',
    survives: 'Greek in Codex Sinaiticus (to Mandate 4) and a manuscript from Mount Athos that lacks the end, which survives in Latin and Ethiopic; many papyri.',
    original: 'Greek',
  },
  diognetus: {
    status: 'An anonymous defence of the Christian way of life, quoted by no ancient writer. Never in the New Testament.',
    survives: 'A single manuscript, found in Constantinople around 1436 and burned in Strasbourg in 1870; known now from copies made before the fire.',
    original: 'Greek',
  },
  tobit: {
    status: 'In Catholic and Orthodox Bibles; not in the Hebrew Bible.',
    survives: 'Greek, in a shorter and a longer form; pieces in Aramaic and Hebrew among the Dead Sea Scrolls.',
    original: 'Aramaic or Hebrew',
  },
  judith: {
    status: 'In Catholic and Orthodox Bibles; not in the Hebrew Bible.',
    survives: 'Greek. It was probably written in Hebrew, but no Hebrew copy survives.',
    original: 'Hebrew',
  },
  'greek-esther': {
    status: 'The Greek Esther, with six passages the Hebrew lacks, is in Catholic and Orthodox Bibles.',
    survives: 'Greek, in two different versions; the Hebrew Esther has none of the six additions.',
    original: 'Greek',
  },
  wisdom: {
    status: 'In Catholic and Orthodox Bibles; not in the Hebrew Bible.',
    survives: 'Greek, the language it was written in, probably in Alexandria.',
    original: 'Greek',
  },
  sirach: {
    status: 'In Catholic and Orthodox Bibles; not in the Hebrew Bible, though rabbis quoted it.',
    survives: 'Greek, translated by the author’s grandson after 132 BCE; about two-thirds of the Hebrew, found from 1896 on in Cairo, at Masada and at Qumran.',
    original: 'Hebrew',
  },
  baruch: {
    status: 'In Catholic and Orthodox Bibles; not in the Hebrew Bible. Catholic Bibles print the Letter of Jeremiah as its chapter 6.',
    survives: 'Greek; a scrap of the Letter of Jeremiah in Greek was found at Qumran.',
    original: 'Hebrew and Greek',
  },
  'greek-daniel': {
    status: 'In Catholic and Orthodox Bibles, as part of Daniel; not in the Hebrew Daniel.',
    survives: 'Greek, in two versions (the Old Greek and Theodotion’s). Here the Song of the Three is in English only.',
    original: 'Greek, perhaps from Hebrew or Aramaic',
  },
  '1-maccabees': {
    status: 'In Catholic and Orthodox Bibles; not in the Hebrew Bible.',
    survives: 'Greek. It was written in Hebrew, which is lost.',
    original: 'Hebrew',
  },
  '2-maccabees': {
    status: 'In Catholic and Orthodox Bibles; not in the Hebrew Bible.',
    survives: 'Greek, the language it was written in: a shortened version of a lost five-volume history by Jason of Cyrene.',
    original: 'Greek',
  },
  '3-maccabees': {
    status: 'In Orthodox Bibles; not in Catholic or Protestant ones.',
    survives: 'Greek, the language it was written in.',
    original: 'Greek',
  },
  '4-maccabees': {
    status: 'In an appendix of Greek Orthodox Bibles; not in Catholic or Protestant ones.',
    survives: 'Greek, the language it was written in.',
    original: 'Greek',
  },
  '1-esdras': {
    status: 'In Orthodox Bibles; in an appendix of the Latin Vulgate.',
    survives: 'Greek: a retelling of the end of Chronicles, Ezra and part of Nehemiah, with a story found nowhere else.',
    original: 'Greek',
  },
  '2-esdras': {
    status: 'In the Ethiopian and Slavonic Bibles; in an appendix of the Latin Vulgate. Chapters 3–14, also called 4 Ezra, are Jewish; 1–2 and 15–16 were added by Christians.',
    survives: 'Latin, Syriac, Ethiopic and other translations of a lost Greek version of a lost Hebrew or Aramaic original.',
    original: 'Hebrew or Aramaic',
  },
  'prayer-of-manasseh': {
    status: 'In Orthodox Bibles; in an appendix of the Latin Vulgate.',
    survives: 'Greek and Syriac, in collections of prayers and songs.',
    original: 'Greek, or perhaps Hebrew',
  },
  'psalm-151': {
    status: 'In Orthodox Bibles; not in Catholic or Protestant ones.',
    survives: 'Greek, in the Septuagint; a longer Hebrew version in the Psalms Scroll from Qumran.',
    original: 'Hebrew',
  },
  didache: {
    status: 'Read in the early church; never in the New Testament.',
    survives: 'One complete Greek copy, written by a scribe named Leo in 1056 and found in Constantinople in 1873; two small fragments from the late 300s.',
    original: 'Greek',
  },
  'gospel-of-thomas': {
    status: 'Buried in Egypt in the 300s; found at Nag Hammadi in 1945.',
    survives: 'One complete Coptic copy in Nag Hammadi Codex II (300s); Greek fragments of about 20 sayings, copied in the 200s and found at Oxyrhynchus.',
    original: 'Coptic',
  },
};
