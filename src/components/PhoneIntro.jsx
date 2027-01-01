import { useState } from 'react';

// Phones, the first time only: three cards on what Attested does, then reading. Skip or × closes it at any point,
// and it never comes back on its own (localStorage), though "How Attested works" stays a tap away in the header.
const KEY = 'attested-intro-seen';
export const introSeen = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return true; } };
const markSeen = () => { try { localStorage.setItem(KEY, '1'); } catch { /* private mode: it just shows again */ } };

const CARDS = [
  {
    title: 'Every word has a score',
    text: 'How well do the earliest copies agree on each word? Most words read the same in all of them; the few that don’t are underlined, so you can see at a glance where the text is solid and where it was in doubt.',
    art: (
      <div className="pi-art pi-score" aria-hidden="true">
        {/* Mark 1:1–2 as Attested actually shows it. */}
        <p>This is the beginning of the gospel of Jesus Christ, <u className="u1">the Son of God</u>. <u className="u3">As</u> it is written in <u className="u1">Isaiah the prophet</u>:</p>
        <small>Mark 1:1–2</small>
        <ul>
          <li><i className="u1" />a few copies differ</li>
          <li><i className="u2" />the copies are divided</li>
          <li><i className="u3" />most read something else</li>
        </ul>
      </div>
    ),
  },
  {
    title: 'Tap a word to see its manuscripts',
    text: 'Each word opens its evidence: the Greek, what it means, and every early copy that has the verse, placed on a timeline by its date. Older copies count for more.',
    art: (
      <div className="pi-art pi-time" aria-hidden="true">
        <span className="pi-when">Mark written ~70</span>
        <b style={{ left: '40%', bottom: 34, width: 18, height: 18 }} />
        <b style={{ left: '52%', bottom: 58, width: 15, height: 15 }} />
        <b style={{ left: '55%', bottom: 16, width: 15, height: 15 }} />
        <b style={{ left: '71%', bottom: 44, width: 12, height: 12 }} />
        <b className="gone" style={{ left: '83%', bottom: 22, width: 10, height: 10 }} />
        <div className="pi-axis"><span>0</span><span>200</span><span>400 CE</span></div>
      </div>
    ),
  },
  {
    title: 'Listen, or read the Greek',
    text: 'Press play to hear a chapter read aloud, with gentle music or sound if you like. Or switch the text to the Greek and Hebrew it was written in, with the English under each word.',
    art: (
      <div className="pi-art pi-listen" aria-hidden="true">
        <span className="pi-play"><svg viewBox="0 0 24 24" width="26" height="26"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg></span>
        <span className="pi-seg"><span className="on">English</span><span lang="grc">Ἑλληνικά</span></span>
      </div>
    ),
  },
];

export default function PhoneIntro({ onDone }) {
  const [i, setI] = useState(0);
  const [x0, setX0] = useState(null);
  const done = () => { markSeen(); onDone(); };
  const last = i === CARDS.length - 1;
  const c = CARDS[i];
  return (
    <div className="pi-back">
      <div className="pi" role="dialog" aria-modal="true" aria-labelledby="pi-title"
        onTouchStart={(e) => setX0(e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (x0 == null) return;
          const dx = e.changedTouches[0].clientX - x0;
          setX0(null);
          if (dx < -50 && !last) setI(i + 1);
          else if (dx > 50 && i > 0) setI(i - 1);
        }}>
        <div className="pi-grab" aria-hidden="true" />
        <button type="button" className="pi-skip" onClick={done}>Skip</button>
        <p className="pi-kick">Welcome to Attested · {i + 1} of {CARDS.length}</p>
        <div className="pi-card" key={i}>
          {c.art}
          <h2 id="pi-title">{c.title}</h2>
          <p>{c.text}</p>
        </div>
        <div className="pi-dots" aria-hidden="true">{CARDS.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
        <button type="button" className="pi-go" onClick={() => (last ? done() : setI(i + 1))}>{last ? 'Start reading' : 'Next'}</button>
      </div>
    </div>
  );
}
