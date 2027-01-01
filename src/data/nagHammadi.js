// The Nag Hammadi library: thirteen codices found near Nag Hammadi, Egypt, in December 1945, and the 52 texts in them
// (46 different works; some are copied more than once). Numbered as scholars cite them: NHC II,2 is Codex II, text 2.
// `slug`: the text is in Attested's library. `copy`: another copy of a work already listed. `note`: a word on it.
export const NH_CODICES = [
  { n: 'I', texts: [
    { t: 'Prayer of the Apostle Paul' }, { t: 'Secret Book of James', slug: 'secret-book-of-james' }, { t: 'Gospel of Truth', slug: 'gospel-of-truth' },
    { t: 'Treatise on the Resurrection', slug: 'treatise-on-the-resurrection', note: 'a letter to Rheginos' }, { t: 'Tripartite Tractate' },
  ] },
  { n: 'II', texts: [
    { t: 'Secret Book of John', slug: 'secret-book-of-john' }, { t: 'Gospel of Thomas', slug: 'gospel-of-thomas' }, { t: 'Gospel of Philip', slug: 'gospel-of-philip' },
    { t: 'Reality of the Rulers', slug: 'reality-of-the-rulers' }, { t: 'On the Origin of the World', slug: 'origin-of-the-world' }, { t: 'Exegesis on the Soul' }, { t: 'Book of Thomas', slug: 'book-of-thomas' },
  ] },
  { n: 'III', texts: [
    { t: 'Secret Book of John', copy: true, slug: 'secret-book-of-john' }, { t: 'Holy Book of the Great Invisible Spirit', note: 'also called the Gospel of the Egyptians' },
    { t: 'Eugnostos the Blessed', slug: 'eugnostos' }, { t: 'Sophia of Jesus Christ', slug: 'sophia-of-jesus-christ', note: 'also called the Wisdom of Jesus Christ' }, { t: 'Dialogue of the Savior', slug: 'dialogue-of-the-savior' },
  ] },
  { n: 'IV', texts: [{ t: 'Secret Book of John', copy: true, slug: 'secret-book-of-john' }, { t: 'Holy Book of the Great Invisible Spirit', copy: true }] },
  { n: 'V', texts: [
    { t: 'Eugnostos the Blessed', copy: true, slug: 'eugnostos' }, { t: 'Apocalypse of Paul' }, { t: 'First Apocalypse of James', slug: 'first-apocalypse-of-james' },
    { t: 'Second Apocalypse of James' }, { t: 'Apocalypse of Adam' },
  ] },
  { n: 'VI', texts: [
    { t: 'Acts of Peter and the Twelve Apostles' }, { t: 'Thunder, Perfect Mind', slug: 'thunder-perfect-mind', note: 'a poem in a divine woman’s voice' },
    { t: 'Authoritative Teaching' }, { t: 'Concept of Our Great Power' }, { t: 'Plato, Republic 588a–589b', note: 'yes, Plato, in Coptic' },
    { t: 'Discourse on the Eighth and Ninth', note: 'Hermetic' }, { t: 'Prayer of Thanksgiving', note: 'Hermetic' }, { t: 'Asclepius 21–29', note: 'Hermetic' },
  ] },
  { n: 'VII', texts: [
    { t: 'Paraphrase of Shem' }, { t: 'Second Discourse of Great Seth' }, { t: 'Apocalypse of Peter', slug: 'coptic-apocalypse-of-peter', note: 'not the better-known Greek one' },
    { t: 'Teachings of Silvanus', slug: 'teachings-of-silvanus' }, { t: 'Three Steles of Seth', slug: 'three-steles-of-seth' },
  ] },
  { n: 'VIII', texts: [{ t: 'Zostrianos' }, { t: 'Letter of Peter to Philip', slug: 'letter-of-peter-to-philip' }] },
  { n: 'IX', texts: [{ t: 'Melchizedek' }, { t: 'Thought of Norea' }, { t: 'Testimony of Truth' }] },
  { n: 'X', texts: [{ t: 'Marsanes' }] },
  { n: 'XI', texts: [{ t: 'Interpretation of Knowledge' }, { t: 'A Valentinian Exposition', note: 'with prayers on anointing, baptism and the Eucharist' }, { t: 'Allogenes' }, { t: 'Hypsiphrone' }] },
  { n: 'XII', texts: [{ t: 'Sentences of Sextus', note: 'sayings also known in Greek' }, { t: 'Gospel of Truth', copy: true, slug: 'gospel-of-truth' }, { t: 'Fragments', note: 'not yet identified' }] },
  { n: 'XIII', texts: [{ t: 'Three Forms of First Thought' }, { t: 'On the Origin of the World', copy: true, slug: 'origin-of-the-world' }] },
];
