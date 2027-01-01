import { gpFirstUrl, gpQUrl } from '../lib/reference.js';
import BookLink from './BookLink.jsx';

// "Seeing the Gospels side by side": who noticed that Matthew, Mark and Luke tell so much in the same words, how
// they laid the Gospels out to see it, and what they made of it, from the 2nd century to now. A history of the tool
// as much as of the theories; the arguments for each order are on "Which Gospel came first?". Opened from the ?.

const ERAS = [
  {
    h: 'Blending them into one',
    items: [
      { y: 'c. 150', who: 'Justin Martyr', what: 'Quotes the first three Gospels in blended form, as if he had them already harmonized.', src: 'gedsh' },
      { y: 'c. 160–175', who: 'Tatian’s Diatessaron', what: 'Weaves all four Gospels into one story, “through the four.” The differences disappear into a single account, and until the 400s it was the Gospel text most Syriac-speaking churches read.', src: 'diat' },
    ],
  },
  {
    h: 'Laying them side by side',
    items: [
      { y: 'early 200s', who: 'Ammonius of Alexandria', key: true, what: 'Writes out Matthew and sets the matching stretches of Mark, Luke and John beside it. It is the earliest known synopsis: the same idea as a modern book of Gospel parallels. It is lost; Eusebius describes it.', src: 'crawford' },
      { y: 'early 300s', who: 'Eusebius of Caesarea', what: 'Fixes Ammonius’s flaw, that only Matthew kept its own order. He numbers short sections in every Gospel and lists the matches in ten tables (“canons”): all four, three of them, two, and each alone. The numbers sat in the margins of Gospel manuscripts for well over a thousand years.', src: 'eusebius' },
    ],
  },
  {
    h: 'Explaining the agreement',
    items: [
      { y: 'c. 400', who: 'Augustine of Hippo', what: 'In The Harmony of the Gospels he notes that Mark tells much “in words almost numerically and identically the same” as Matthew, and calls Mark Matthew’s “attendant and epitomizer.” Later in the same work, many scholars read him as allowing that Mark drew on Matthew and Luke both. His order, Matthew, Mark, Luke, held for over a thousand years.', src: 'augustine' },
      { y: '1500s', who: 'The Reformers', what: 'Harmonies stay the way to read the Gospels together. John Calvin writes his commentary on the first three as one harmony.', src: 'britannica' },
    ],
  },
  {
    h: 'The synopsis, and the problem',
    items: [
      { y: '1764–66', who: 'Henry Owen; Anton Friedrich Büsching', what: 'Argue that Mark was written last, from Matthew and Luke.', src: 'reicke' },
      { y: '1774–76', who: 'Johann Jakob Griesbach', key: true, what: 'Prints Matthew, Mark and Luke in Greek in parallel columns, each in its own order, first in his Greek New Testament and in 1776 as its own book. The word “synoptic” comes from it. Then, in 1789, his theory: Mark wrote last, from Matthew and Luke.', src: 'griesbach' },
      { y: '1778–94', who: 'Lessing; Eichhorn', what: 'Propose a lost first Gospel, in Hebrew or Aramaic, behind all three.', src: 'carlson' },
      { y: '1786', who: 'Gottlob Christian Storr', what: 'The first to argue that Mark came first.', src: 'carlson' },
    ],
  },
  {
    h: 'Mark first, and Q',
    items: [
      { y: '1835', who: 'Karl Lachmann', what: 'Compares the order of the stories, two Gospels at a time. Matthew and Luke rarely agree against Mark’s order, and that becomes the main argument for Mark first.', src: 'neirynck' },
      { y: '1838', who: 'Christian Gottlob Wilke; Christian Hermann Weisse', what: 'Independently argue for Mark first. Weisse adds a lost collection of sayings behind what Matthew and Luke share without Mark, later called Q.', src: 'twosource' },
      { y: '1863', who: 'Heinrich Julius Holtzmann', what: 'His case for Mark and a sayings source wins over most German scholars.', src: 'twosource' },
      { y: '1892', who: 'Albert Huck', what: 'Publishes a Greek synopsis of the first three Gospels as a companion to Holtzmann’s commentary. Revised by Hans Lietzmann, it became the standard layout for decades.', src: 'huck' },
      { y: '1924', who: 'B. H. Streeter', what: 'The Four Gospels states the case in English: Mark and Q, plus material only Matthew has (M) and only Luke has (L).', src: 'twosource' },
    ],
  },
  {
    h: 'In English, and the question reopened',
    items: [
      { y: '1949', who: 'Burton H. Throckmorton Jr.', key: true, what: <>Gospel Parallels follows Huck–Lietzmann’s arrangement (9th edition, 1936) with an English text. Now in its fifth edition (1992, the NRSV), it is still a standard synopsis, and Attested’s passages follow its divisions.</>, src: 'throck' },
      { y: '1955', who: 'Austin Farrer', what: '“On Dispensing with Q”: Mark first, but Luke knew Matthew, so no Q is needed. Later argued by Michael Goulder and Mark Goodacre.', src: 'farrer' },
      { y: '1963', who: 'Robert Lindsey', what: 'Translating Mark into Hebrew, he comes to think Luke came first and Mark used Luke. The Jerusalem School of Synoptic Research builds on it.', src: 'lindsey' },
      { y: '1964', who: 'William R. Farmer', what: 'The Synoptic Problem revives Griesbach’s order (Matthew, Luke, Mark), now often called the Two-Gospel hypothesis.', src: 'farmer' },
    ],
  },
];

const SOURCES = {
  gedsh: ['Gorgias Encyclopedic Dictionary of the Syriac Heritage, “Diatessaron”', 'https://gedsh.bethmardutho.org/Diatessaron'],
  diat: ['“Diatessaron,” Wikipedia', 'https://en.wikipedia.org/wiki/Diatessaron'],
  crawford: ['Matthew R. Crawford, “Ammonius of Alexandria, Eusebius of Caesarea and the Origins of Gospels Scholarship,” New Testament Studies 61 (2015)', 'https://www.cambridge.org/core/journals/new-testament-studies/article/ammonius-of-alexandria-eusebius-of-caesarea-and-the-origins-of-gospels-scholarship/25898DA3E2949C347E656A28682953EF'],
  eusebius: ['Eusebius, Letter to Carpianus; “Eusebian Canons,” Wikipedia', 'https://en.wikipedia.org/wiki/Eusebian_Canons'],
  augustine: ['Augustine, The Harmony of the Gospels 1.2.4 (tr. S. D. F. Salmond)', 'https://bkv.unifr.ch/works/cpl-273-1/versions/the-harmony-of-the-gospels/divisions/8'],
  britannica: ['Encyclopaedia Britannica, “The Synoptic problem”', 'https://www.britannica.com/topic/biblical-literature/The-Synoptic-problem'],
  reicke: ['Bo Reicke, “Griesbach’s answer to the Synoptic Question,” in J. J. Griesbach: Synoptic and Text-Critical Studies 1776–1976 (Cambridge, 1978)', 'https://www.cambridge.org/core/books/j-j-griesbach-synoptic-and-text-critical-studies-17761976/griesbachs-answer-to-the-synoptic-question/E7E76CBA76236B1D1C785BBC5E9FFC23'],
  griesbach: ['B. Orchard and T. R. W. Longstaff, eds., J. J. Griesbach: Synoptic and Text-Critical Studies 1776–1976 (Cambridge, 1978)', 'https://www.cambridge.org/core/books/j-j-griesbach-synoptic-and-text-critical-studies-17761976/05B8E4F375C52E96043FE5974C22F61D'],
  carlson: ['Stephen C. Carlson, “Chronology of the Synoptic Problem”', 'https://hypotyposeis.org/synoptic-problem/2004/09/chronology-of-synoptic-problem.html'],
  neirynck: ['Frans Neirynck, “Synoptic Problem,” New Jerome Biblical Commentary (1990)', null],
  twosource: ['“Two-source hypothesis,” Wikipedia', 'https://en.wikipedia.org/wiki/Two-source_hypothesis'],
  huck: ['Albert Huck, Synopse der drei ersten Evangelien, preface (6th ed.)', 'https://archive.org/details/synopsederdreier00huckuoft'],
  throck: ['Throckmorton, Gospel Parallels, 5th ed. (Thomas Nelson, 1992), catalog record', 'https://catalog.hathitrust.org/Record/102324597'],
  farrer: ['Austin Farrer, “On Dispensing with Q,” in Studies in the Gospels, ed. D. E. Nineham (Blackwell, 1955)', 'https://en.wikipedia.org/wiki/Farrer_hypothesis'],
  lindsey: ['“Jerusalem school hypothesis,” Wikipedia', 'https://en.wikipedia.org/wiki/Jerusalem_school_hypothesis'],
  farmer: ['C. M. Tuckett, The Revival of the Griesbach Hypothesis (Cambridge, 1983)', 'https://www.cambridge.org/core/books/revival-griesbach-hypothes/some-aspects-of-the-history-of-the-study-of-the-synoptic-problem/03916DAD3D37046164F5011FB4080B81'],
};
const ORDER = Object.keys(SOURCES);

// Books to go further, one for each main answer, and the history itself.
const READING = [
  { who: 'Mark Goodacre', what: 'The Synoptic Problem: A Way Through the Maze (2001)', why: 'A clear introduction to the evidence and the main answers, by a leading critic of Q.', url: 'http://markgoodacre.org' },
  { who: 'John S. Kloppenborg', what: 'Excavating Q (2000)', why: 'The fullest case for Q and what it can tell us.' },
  { who: 'William R. Farmer', what: 'The Synoptic Problem: A Critical Analysis (1964)', why: 'The book that reopened the question, arguing for Matthew first and Mark last.' },
  { who: 'Matthew R. Crawford', what: 'The Eusebian Canon Tables (2019)', why: 'How Eusebius’s tables worked, and how readers used them for a thousand years.' },
  { who: 'Burton H. Throckmorton Jr.', what: 'Gospel Parallels, 5th ed. (1992)', why: 'The synopsis behind Attested’s passages, in English, with the manuscripts’ variant readings.' },
];
const num = (k) => ORDER.indexOf(k) + 1;

export default function GpHistory() {
  return (
    <>
      <p className="books-sub">
        Matthew, Mark and Luke tell many of the same stories in the same words. Readers have noticed for as long as there
        have been four Gospels. What changed over the centuries was how they laid the Gospels out to see it, and what they
        thought it meant. This is a short history of both, leading to the book Attested’s passages come from.
      </p>
      <ol className="gh-eras">
        {ERAS.map((era) => (
          <li key={era.h} className="gh-era">
            <h2 className="cn-h3">{era.h}</h2>
            <ol className="gh-list">
              {era.items.map((x) => (
                <li key={x.who} className={`gh-item${x.key ? ' gh-key' : ''}`}>
                  <span className="gh-y">{x.y}</span>
                  <div>
                    <b>{x.who}</b>
                    <p>{x.what} <a className="gh-ref" href={`#gh-src-${x.src}`} aria-label={`Source ${num(x.src)}`}>[{num(x.src)}]</a></p>
                  </div>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
      <p className="books-sub">
        Today most scholars hold that Mark came first, and most of those also hold to Q; a growing number follow Farrer and
        do without it; a minority put Matthew first. The arguments for each are on <a href={gpFirstUrl()}>Which Gospel came first?</a> and{' '}
        <a href={gpQUrl()}>What about Q?</a>. Parallels lets you try any of these orders and see what each implies.
      </p>
      <p className="books-sub">
        Attested’s passage divisions follow <BookLink id="throckmorton">Gospel Parallels</BookLink>. The word-by-word matching
        is its own, computed from the Greek: it starts from what is unmistakably shared (runs of the same words, rare words
        both have) and works outward, so treat it as a careful guide, not a verdict.
      </p>
      <h2 className="cn-h3">Further reading</h2>
      <ul className="gh-reading">
        {READING.map((r) => (
          <li key={r.what}><b>{r.who}</b>, {r.url ? <a href={r.url} target="_blank" rel="noopener"><i>{r.what}</i> ↗</a> : <i>{r.what}</i>}. <span>{r.why}</span></li>
        ))}
      </ul>
      <h2 className="cn-h3">Sources</h2>
      <ol className="gh-sources">
        {ORDER.map((k) => (
          <li key={k} id={`gh-src-${k}`}>{SOURCES[k][1] ? <a href={SOURCES[k][1]} target="_blank" rel="noopener">{SOURCES[k][0]}</a> : SOURCES[k][0]}</li>
        ))}
      </ol>
    </>
  );
}
