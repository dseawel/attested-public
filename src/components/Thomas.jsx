import { useEffect, useMemo, useRef, useState } from 'react';
import { useJson, load } from '../hooks/useData.js';
import { ABBR, NAME, refLabel, refHref, keysIn, verseText, scenes } from '../lib/thomasMatch.js';
import { Marked } from './GospelMatch.jsx';
import Loader from './Loader.jsx';

// Thomas and the Gospels: the 114 sayings of the Gospel of Thomas in their own order, each beside the Gospel saying
// most like it. A saying the Gospels tell in one scene (Mark 10:31 and Matthew 19:30) shares a card; the other
// places it turns up are links under the card, and tapping one brings it into the card. Sayings with no match leave
// the Gospel side empty: that emptiness is half of what the page shows.

// The chapters a card needs, loaded when it comes near the screen.
function usePassage(ref, near) {
  const [text, setText] = useState(null);
  useEffect(() => {
    if (!near || !ref) return undefined;
    let live = true;
    const [b, c, v1, v2] = ref;
    load(`${b}-${String(c).padStart(2, '0')}.json`).then((d) => {
      if (!live) return;
      setText(d.verses.filter((v) => v.v >= v1 && v.v <= v2).map((v) => ({ v: v.v, t: verseText(v) })));
    }, () => live && setText([]));
    return () => { live = false; };
  }, [near, ref]);
  return text;
}

function useNear(ref) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '600px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, near]);
  return near;
}

function Row({ s, index }) {
  const box = useRef(null);
  const near = useNear(box);
  const groups = useMemo(() => (s.par ? scenes(s.par, index) : []), [s.par, index]);
  // The card shows the scene most Gospels share (ties: the first listed); "also" holds the rest.
  const first = useMemo(() => groups.reduce((a, g) => (g.refs.length > a.refs.length ? g : a), groups[0]), [groups]);
  const [shown, setShown] = useState(null);
  const ref = shown ?? first?.refs[0] ?? null;
  const scene = groups.find((g) => g.refs.includes(ref)) ?? null;
  const text = usePassage(ref, near);
  const sayingText = s.text.join(' ');
  const shared = useMemo(() => {
    if (!text) return new Set();
    const a = keysIn(sayingText), b = keysIn(text.map((x) => x.t).join(' '));
    return new Set([...a].filter((k) => b.has(k)));
  }, [text, sayingText]);
  const others = (s.par ?? []).filter((r) => !scene?.refs.includes(r));
  return (
    <section ref={box} className={`th-row${s.par ? '' : ' none'}`} id={`thomas-${s.n}`} style={ref ? { '--c': `var(--${ABBR[ref[0]]})` } : undefined}>
      <div className="th-gospel">
        {ref && (
          <article className="th-card">
            <header>
              {scene.refs.map((r) => <i key={r.join()} className={`th-dot g-${ABBR[r[0]]}`} title={NAME[r[0]]} />)}
              <a href={refHref(ref)} title="See where it sits">{refLabel(ref)}</a>
              {scene.refs.length > 1 && <span className="th-same">{scene.refs.filter((r) => r !== ref).map(refLabel).join(', ')} (same scene)</span>}
            </header>
            <p>{text ? text.map((x) => <span key={x.v}><Marked text={x.t} shared={shared} /> </span>) : '…'}</p>
            {others.length > 0 && (
              <footer>also{' '}
                {others.map((r, i) => (
                  <span key={r.join()}>{i > 0 && ' · '}<button type="button" onClick={() => setShown(r)}>{refLabel(r)}</button></span>
                ))}
              </footer>
            )}
          </article>
        )}
      </div>
      <div className="th-saying">
        <h3><span className="th-n">{s.n}</span>{s.title}{s.greek && <small title={`A Greek copy of this saying survives in ${s.greek}`}> · Greek in {s.greek}</small>}</h3>
        {s.text.map((p) => <p key={p}><Marked text={p} shared={shared} /></p>)}
      </div>
    </section>
  );
}

export default function Thomas() {
  const { data, error } = useJson('thomas.json');
  const { data: index } = useJson('parallels/index.json');
  if (error) return <p className="failure">Couldn’t load the Gospel of Thomas. Check your connection and reload the page.</p>;
  if (!data) return <Loader />;
  const matched = data.sayings.filter((s) => s.par).length;
  return (
    <div className="th">
      <div className="th-intro">
        <p>
          In 1945, near Nag Hammadi in Egypt, farmers dug up a jar of books. One was a Gospel with no story at all: 114
          sayings of Jesus, one after another, “the hidden sayings that the living Jesus spoke and Didymos Judas Thomas
          wrote down”. Greek scraps of it had already turned up at Oxyrhynchus, copied about 200; the Coptic book was
          copied in the 300s.
        </p>
        <p>
          {matched} of its sayings are like one in Matthew, Mark, Luke or John; the rest are not. Here they are side by
          side, in Thomas’s order, with the words they share marked. Where the Gospels have it in more than one place,
          the others are listed under the card.
        </p>
        <details className="th-q">
          <summary>Did Thomas copy the Gospels?</summary>
          <p>
            Scholars have argued about it since the 1950s. Some find Thomas independent of the Gospels: a collection of
            sayings handed down on its own, sometimes in a simpler form, and so a witness to Jesus’ teaching alongside
            them, much like Q (Stephen J. Patterson, <i>The Gospel of Thomas and Jesus</i>, 1993). Others find signs that
            it knew the Gospels as we have them, since it sometimes follows wording that is Matthew’s or Luke’s own
            editing (Mark Goodacre, <i>Thomas and the Gospels</i>, 2012). Many date it to the early 100s; some to the
            first century.
          </p>
        </details>
      </div>
      <div className="th-cols" aria-hidden="true"><span>The Gospels</span><span>Thomas</span></div>
      {data.sayings.map((s) => <Row key={s.n} s={s} index={index} />)}
      <p className="th-sub">{data.subscript}</p>
      <p className="au-src">{data.translation} {data.parallels} {data.greek} The Gospels in the Berean Standard Bible.</p>
    </div>
  );
}
