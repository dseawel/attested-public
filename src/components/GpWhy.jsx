import { SUGGEST_URL } from '../config.js';
import { useJson } from '../hooks/useData.js';
import { bookBySlug } from '../data/books.js';
import { refToUrl, gpFirstUrl, gpQUrl, profileUrl } from '../lib/reference.js';

// "Why does copying matter?": what Gospel Parallels shows and what it doesn't (and that it's ongoing, with a link for corrections), then
// what copying would mean (read from more than one side), what the writers chose to leave out (measured), and
// why they changed what they kept. Opened from Parallels' ? menu, in a sheet over the desk.

const gp = (n, writer) => refToUrl({ tool: 'parallels', passage: n, writer });
function verse(slug, c, f, t) {
  const b = bookBySlug(slug);
  return <a href={refToUrl({ tool: 'text', book: b, chapter: c, from: f, to: t ?? f })}>{b.name} {c}:{f}{t && t > f ? `–${t}` : ''}</a>;
}
const pc = (x) => `${Math.round(x * 100)}%`;

export default function GpWhy() {
  const { data } = useJson('parallels/profiles.json');
  const mt = data?.mt;
  const lk = data?.lk;
  return (
    <>
      <aside className="why-credit gp-honest" aria-labelledby="gp-honest-h">
        <p className="why-credit-k" id="gp-honest-h">What this shows, and what it doesn’t</p>
        <p className="why-credit-body">
          Parallels shows one thing: where the Gospels share wording so closely that one writer must have worked from
          another’s text, or both from a common source. It isn’t about which manuscripts are right, and it doesn’t argue
          for or against any belief. The matches are computed from the Greek, word by word, so they’re imperfect: some
          will be missed and some will be wrong. The aim is to show the overlap as plainly and fairly as possible, and
          the work is ongoing. If you spot a mistake or read a passage differently,{' '}
          <a href={SUGGEST_URL} target="_blank" rel="noopener">send feedback</a>. Corrections are welcome and get used.
        </p>
      </aside>

      <h2 className="cn-h3">If they copied, what does it mean?</h2>
      <p className="books-sub">
        Most scholars agree that Matthew, Mark and Luke are related on the page: whole sentences match, word for word, in
        Greek, often in the same order. What that means is read in different ways.
      </p>
      <div className="readings">
        <div className="reading">
          <b>Trusted sources, carefully used</b>
          <p>
            Luke says outright that he drew on earlier accounts handed down by eyewitnesses ({verse('luke', 1, 1, 4)}).
            Working from a trusted written source is what careful ancient historians did, and early tradition says Mark
            wrote down what Peter taught. Where Matthew and Luke follow Mark, they show their trust in it. And each also
            has material of its own, as do John and Paul: there, several witnesses tell of the same Jesus.
          </p>
          <ul>
            <li>Richard Bauckham, Jesus and the Eyewitnesses (2nd ed., Eerdmans, 2017)</li>
            <li>Craig L. Blomberg, The Historical Reliability of the Gospels (2nd ed., IVP, 2007)</li>
            <li>Papias, quoted in Eusebius, Church History 3.39.15</li>
          </ul>
        </div>
        <div className="reading">
          <b>One story, retold</b>
          <p>
            Copied agreement isn’t independent confirmation. Where all three tell a story in the same words, that is
            largely one witness, Mark, retold twice. The writers were reworking a tradition that had already taken shape,
            and changing it as they went, so the differences matter as much as the matches.
          </p>
          <ul>
            <li>Bart D. Ehrman, Jesus, Interrupted (HarperOne, 2009)</li>
            <li>E. P. Sanders and Margaret Davies, Studying the Synoptic Gospels (SCM, 1989)</li>
          </ul>
        </div>
        <div className="reading">
          <b>Not copied at all</b>
          <p>
            A minority holds that the writers didn’t copy one another: the shared wording comes from teaching that was
            memorized and passed on by mouth. Many who accept copying agree that memory and retelling shaped the Gospels
            too, which may explain why matching stories so often differ in their details.
          </p>
          <ul>
            <li>Eta Linnemann, Is There a Synoptic Problem? (Baker, 1992)</li>
            <li>James D. G. Dunn, Jesus Remembered (Eerdmans, 2003), on oral tradition</li>
          </ul>
        </div>
      </div>
      <p className="books-sub">
        Both sides lean on the same test: a saying or event told by several <i>independent</i> sources is more likely to
        go back to Jesus. They disagree about how independent the Gospels are.
      </p>

      <h2 className="cn-h3">Then they chose what to leave out</h2>
      <p className="books-sub">
        If Matthew and Luke had Mark open in front of them, then everything of Mark’s they don’t have, they left out.
      </p>
      {mt && lk && (
        <div className="qs-stats">
          <div><b>{pc(mt.keepsOfMark)}</b><span>of Mark’s wording kept by Matthew, in the stories he retells</span></div>
          <div><b>{pc(lk.keepsOfMark)}</b><span>kept by Luke</span></div>
          <div><b>{mt.leftOut.length}</b><span>of Mark’s sections Matthew leaves out entirely</span></div>
          <div><b>{lk.leftOut.length}</b><span>Luke leaves out, eight of them in one stretch</span></div>
        </div>
      )}
      <p className="books-sub">
        Luke skips everything from Jesus walking on the water to the blind man at Bethsaida ({verse('mark', 6, 45)} to{' '}
        {verse('mark', 8, 26)}), sometimes called his “great omission”. Matthew leaves out the two healings where Jesus
        uses spit: a deaf man, and the blind man at Bethsaida, who sees clearly only at a second touch. See what each kept and cut:{' '}
        <a href={profileUrl('mt')}>Matthew’s choices</a> · <a href={profileUrl('lk')}>Luke’s choices</a>.
      </p>
      <p className="books-sub">
        And if Luke also knew Matthew, as some scholars argue, he left out still more: Matthew’s wise men and the flight to
        Egypt, for a quite different birth story of his own; and Jesus meeting his followers on a mountain in Galilee, for
        appearances in and near Jerusalem ({verse('matthew', 28, 16, 17)}; {verse('luke', 24, 49)}). For many scholars,
        these differences are the best reason to think Luke didn’t know Matthew, and that the two shared a lost source
        instead. 
        <a href={gpQUrl()}>What about Q?</a> · <a href={gpFirstUrl()}>Which Gospel came first?</a>
      </p>

      <h2 className="cn-h3">And why change the rest at all?</h2>
      <p className="books-sub">
        Even where they follow Mark closely, Matthew and Luke rarely copy him exactly. The reasons scholars give:
      </p>
      <div className="readings">
        <div className="reading">
          <b>What they believed</b>
          <p>
            In Mark a rich man calls Jesus “Good Teacher”, and Jesus answers, “Why do you call Me good? No one is good except
            God alone.” Matthew has, “Why do you ask Me about what is good?”, perhaps because Mark’s question seemed to deny
            that Jesus was good. <a href={gp('189', 'mt')}>Compare them</a>.
          </p>
        </div>
        <div className="reading">
          <b>How the disciples look</b>
          <p>
            In the storm, Mark’s disciples ask, “Teacher, don’t You care that we are perishing?” In Matthew they cry, “Lord, save
            us!” After Jesus walks on the water, Mark says their hearts were hardened; Matthew says they worshipped him.{' '}
            <a href={gp('50', 'mt')}>The storm</a> · <a href={gp('113', 'mt')}>On the water</a>.
          </p>
        </div>
        <div className="reading">
          <b>Who they wrote for</b>
          <p>
            Matthew writes for readers steeped in Jewish scripture, so he points to prophecies fulfilled. Luke writes for
            “most excellent Theophilus” and a wider Greek-speaking world, and promises an orderly account.
          </p>
        </div>
        <div className="reading">
          <b>Style</b>
          <p>
            Mark’s Greek is plain and quick: he says “immediately” 42 times, Matthew 18 and Luke 7, though both are longer.
            They smooth his wording and trim his repetitions. <a href={gpFirstUrl()}>More on Mark’s style</a>.
          </p>
        </div>
        <div className="reading">
          <b>Other sources, and memory</b>
          <p>
            They knew other tellings too, written or remembered, and sometimes preferred them. Where Matthew and Luke agree
            against Mark, that may be why.
          </p>
        </div>
      </div>
      <p className="au-src">
        A summary of common scholarly readings, drafted for this app; the figures are computed from the Greek, as on every
        passage. Every point links to its verses or passages, so you can check it yourself.
      </p>
    </>
  );
}
