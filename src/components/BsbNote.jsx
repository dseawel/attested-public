// Why the Berean Standard Bible: in How Read works, and on its own page from Parallels' ? menu. Only the translation:
// the score (New Testament only) is explained with the score, in How Read works.
// Sources: berean.bible (terms: public domain from 30 April 2023; makers: Bible Hub, Discovery Bible, OpenBible.com and
// the Berean Bible Translation Committee; committee: open translation tables). First published 2016. The name: their About
// page (bereanbibles.com/about-berean-study-bible) opens with Acts 17:11 and says "Inspired by the words in the Book of Acts".
// The numbers are counted from Attested's own data (public/data/<book>-<NN>.json, Dec 2026): 138,131 Greek words in the
// New Testament, every English word tied to one, 8.6% of the English supplied in [brackets]. The Serving Two Masters
// example (Matthew 6:24, Luke 16:13: 26 identical Greek words) is from public/data/parallels.

// Mark 1:1, English over Greek. A phrase with no Greek word of its own (supplied) leans on the word it goes with.
const TRACE = [
  ['[This is the]', null, true],
  ['beginning', 'Ἀρχὴ'],
  ['of the', 'τοῦ'],
  ['gospel', 'εὐαγγελίου'],
  ['of Jesus', 'Ἰησοῦ'],
  ['Christ,', 'Χριστοῦ'],
  ['the Son', 'Υἱοῦ'],
  ['of God.', 'Θεοῦ'],
];

// Lays the words out in rows that fit `width` (phones get two rows), each English phrase over its Greek word.
function Trace({ width }) {
  const em = 6.9, gap = 10, rowH = 100;
  const cols = TRACE.map(([en, gr]) => Math.max(en.length, (gr || '').length) * em + gap);
  // as few rows as fit, with the words shared out evenly between them
  const total = cols.reduce((a, b) => a + b, 0);
  const target = total / Math.ceil(total / width);
  const rows = [[]];
  let used = 0;
  cols.forEach((w, i) => {
    if (used + w / 2 > target && rows.at(-1).length) { rows.push([]); used = 0; }
    rows.at(-1).push(i);
    used += w;
  });
  const h = rows.length * rowH;
  return (
    <svg className="bsb-trace" viewBox={`0 0 ${width} ${h}`} role="img" aria-label="Mark 1:1: every English word leads back to a Greek word">
      {rows.map((row, r) => {
        let x = 0;
        const cx = row.map((i) => { const c = x + cols[i] / 2; x += cols[i]; return c; });
        const y = r * rowH;
        return row.map((i, k) => {
          const [en, gr, supplied] = TRACE[i];
          // a supplied phrase points at the next word's Greek
          const to = supplied ? cx[k + 1] ?? cx[k] : cx[k];
          return (
            <g key={i}>
              <text x={cx[k]} y={y + 22} textAnchor="middle" className={supplied ? 'en supplied' : 'en'}>{en}</text>
              {gr && <text x={cx[k]} y={y + 92} textAnchor="middle" className="gr" lang="grc">{gr}</text>}
              <path d={`M${cx[k]} ${y + 30} L${to} ${y + 76}`} className={supplied ? 'ln dashed' : 'ln'} />
            </g>
          );
        });
      })}
    </svg>
  );
}

export default function BsbNote({ phone = false, heading = true }) {
  const tap = phone ? 'Tap' : 'Hover over';
  return (
    <div className="bsb-note">
      {heading && <p className="bsb-kicker">The translation</p>}
      {heading && <h3>Berean Standard Bible</h3>}
      <p>A modern English translation made from the Hebrew and Greek, and given away to everyone.</p>

      <figure className="bsb-fig">
        <Trace width={phone ? 330 : 600} />
        <figcaption>Mark 1:1. Every English word leads back to a Greek word; the dashed line is a phrase the translators supplied so the English reads naturally.</figcaption>
      </figure>

      <div className="bsb-stats">
        <div><b>138,131</b><span>Greek words in the New Testament</span></div>
        <div><b>100%</b><span>of the English tied to a Greek word</span></div>
        <div><b>8.6%</b><span>supplied words, shown in [brackets]</span></div>
      </div>

      <div className="bsb-time"><span><b>2016</b> first published</span><i /><span><b>2023</b> public domain</span><i /><span><b>Today</b> free in Attested</span></div>

      <ul className="bsb-why">
        <li><span className="dot read" />{tap} any word to see the Greek or Hebrew behind it.</li>
        <li><span className="dot mk" />Parallels compares the Gospels in the Greek they share. Where the Greek matches, the BSB’s English matches too: Matthew 6:24 and Luke 16:13 share 26 Greek words, and read almost word for word alike.</li>
        <li><span className="dot plain" />One text everywhere: what you read, what you hear and what’s highlighted all match word for word.</li>
      </ul>

      <h4>Why “Berean”</h4>
      <blockquote className="bsb-quote">
        <p>Now the Bereans were more noble-minded than the Thessalonians, for they received the message with great eagerness and examined the Scriptures every day to see if these teachings were true.</p>
        <cite>Acts 17:11, BSB</cite>
      </blockquote>
      <p>The name points to this verse: Berea was a city in Macedonia where, in Acts, the listeners checked what Paul taught against the Scriptures for themselves. The BSB’s own <a href="https://bereanbibles.com/about-berean-study-bible/" target="_blank" rel="noopener">About page</a> opens with the verse and calls the translation “inspired by the words in the Book of Acts.”</p>
      <p>Attested shares that instinct, aimed at the text itself. It doesn’t ask you to take anyone’s word for what the Bible says, how well its words survive, or who copied from whom. It puts the evidence in front of you (the Greek and Hebrew, the manuscripts, the Gospels side by side) so you can examine it and see for yourself whether these things are so.</p>

      <h4>Its limitations</h4>
      <p>Every translation has limitations, and the BSB is no exception. Some scholars prefer other versions, and any translation carries something of its translators’ perspective. (The BSB’s team is evangelical; it keeps masculine generic language, such as “brothers” where the Greek can include sisters; and some of its renderings are disputed.)</p>
      <h4>Why we chose it for Attested</h4>
      <p>Attested needs a translation that ties every English word to the Greek or Hebrew behind it, and that anyone is free to use. The BSB does both. It gives one consistent text to read and to hear, and it lets Parallels line the Gospels up word for word, so the agreements, and the changes, are easy to see wherever one text was copied from another. And where a translation choice matters, you don’t have to rely on it: the original is a {phone ? 'tap' : 'click'} away.</p>

      <p className="bsb-foot">Made by Bible Hub, Discovery Bible, OpenBible.com and the Berean Bible Translation Committee, and dedicated to the public domain on April 30, 2023. Attested is free in the same spirit. <a href="https://berean.bible" target="_blank" rel="noopener">berean.bible</a></p>
    </div>
  );
}
