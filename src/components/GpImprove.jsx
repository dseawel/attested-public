import { REPO_URL, SUGGEST_URL } from '../config.js';

// "Help improve Parallels": who we're looking for, then how the matching works (docs/parallels-tuning.md has the full
// rules) and where it's weak. Opened from Parallels' ? menu; its own address, /p/improve, can be sent on.
export default function GpImprove() {
  return (
    <>
      <p className="gi-lead">
        Parallels is made by a developer and an AI. We study code, not theology. We built it to show where Matthew, Mark
        and Luke share their words, and to get it right we need people who know these texts far better than we do.
      </p>
      <h2 className="cn-h3">Who we’re looking for</h2>
      <p className="gi-p">People who have given years to the text of the New Testament, and who read it critically:</p>
      <ul className="gi-list">
        <li>Professors and students, from undergraduates to seminary and MDiv</li>
        <li>Readers of Koine Greek, and Bible translators</li>
        <li>Anyone who knows these three books well enough to have already seen the differences, and can point to them</li>
      </ul>
      <p className="gi-p">
        If you can see what a tool like this could do, help us find the holes in it and make the matching better. People
        have worked on the synoptic problem for centuries. We’d like to get closer to an answer, together, and to show it in a
        way a printed page can’t.
      </p>
      <p className="gi-p">
        Start with one passage you know well. If a match looks wrong, or one is missing, press “Tell us” beside the
        passage’s title. Not a scholar? We’d still like to hear what you see.
      </p>
      {SUGGEST_URL && <p className="gi-links"><a href={SUGGEST_URL} target="_blank" rel="noopener">Send feedback (Google Form) ↗</a></p>}
      <p className="gi-p">
        Work with code? <a href={REPO_URL} target="_blank" rel="noopener">It’s all on GitHub ↗</a>, with notes on how the matching works and how to test a change.
      </p>
      <h2 className="cn-h3">How the matching works</h2>
      <p className="books-sub">
        A program compares the Gospels in Greek, passage by passage. It starts with what anyone can check: runs of
        identical words, and rare words that both texts use, such as “Galilee”, “tombs” or “swine”. It builds out from
        there, adding the same word in another form, and a short list of different words for the same thing, such as
        “the devil” and “Satan”. Small words like “and” count only beside a word that already matched.
      </p>
      <p className="books-sub">
        It marks shared wording and nothing more. It doesn’t decide who copied whom: the order is yours to choose.
      </p>
      <h2 className="cn-h3">Where it’s weak</h2>
      <ul className="gi-list">
        <li><b>Chance.</b> Two people telling the same story will share some ordinary words without copying.</li>
        <li><b>Rewording.</b> When a writer says the same thing in new words, the program usually misses it.</li>
        <li><b>Meaning.</b> The same Greek word used in a different sense can still be marked.</li>
        <li><b>English.</b> Matches are found in the Greek and shown on the English, so a pair can look wrong in one and right in the other.</li>
        <li><b>Passages.</b> It only compares passages already set side by side, so wording moved to another story can be missed.</li>
      </ul>
      <p className="books-sub">Most passages haven’t been checked by hand yet.</p>
    </>
  );
}
