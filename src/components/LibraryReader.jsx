import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { useJson } from '../hooks/useData.js';
import LibNarrator from './LibNarrator.jsx';
import { PhoneToolbar, PlayerFloat } from './PhoneChrome.jsx';
import { NoAudio } from './AudioPills.jsx';
import { audioBus, subscribeMini, getPlayerClock, subscribeNowPlaying, getNowPlaying, setPlayerMini } from '../lib/voice.js';
import { Wave } from '../lib/playerShape.jsx';
import { useMedia } from '../hooks/useMedia.js';
import Tooltip from './Tooltip.jsx';
import { shortGloss } from '../lib/coptic.js';
import IlinToggle from './IlinToggle.jsx';
import { useTooltip } from '../hooks/useTooltip.js';
import { pronounce } from '../lib/pronounce.js';
import { GospelMatch, GospelBars, Marked } from './GospelMatch.jsx';
import { ABOUT, SHOWN, libBySlug } from '../data/library.js';
import { refToUrl } from '../lib/reference.js';
import { shareUrl } from '../lib/share.js';
import ShareButton from './ShareButton.jsx';
import TextSettings from './TextSettings.jsx';
import { useLanguageControl, useOriginalReset } from '../lib/readingLanguage.js';
import { PHONE } from '../lib/phone.js';
import Loader from './Loader.jsx';

// Other writings: a book outside the Bible, read like a chapter of the Bible. English beside the oldest text that
// survives (Greek, or Coptic where the Coptic is the oldest complete copy), with a band saying where the book stands
// and what survives of it. No audio, no manuscript evidence per word: for most of these there is none to give. In
// the Coptic, a word opens the dictionary's senses for its parts.

const LANG = { gk: 'Ελληνικά', cop: 'ⲙⲛ̄ⲧⲣⲙ̄ⲛ̄ⲕⲏⲙⲉ' }; // each language's own name for itself (Sahidic Coptic: "the Egyptian tongue")
const LANG_NAME = { gk: 'Greek', cop: 'Coptic' };

let copticFont = false;
function useCopticFont(on) {
  useEffect(() => {
    if (!on || copticFont) return;
    copticFont = true;
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Coptic&display=swap';
    document.head.appendChild(l);
  }, [on]);
}

// A Greek word with its dictionary form, meaning and grammar: shown on hover (with a mouse), and on tap or click.
function GreekWords({ text, g, tip, onOpen }) {
  return text.split(' ').map((w, i) => {
    const x = g[i];
    if (!x) return <span key={i}>{w} </span>;
    const [lem, gl, gram] = x;
    const content = (
      <>
        <div className="tip-m">{pronounce(w.replace(/[.,;·:!?“”"’]/g, ''))}{lem && <> · <span lang="grc">{lem}</span></>}</div>
        {gl && <div className="tip-e">“{gl}”</div>}
        {gram && <div>{gram}</div>}
      </>
    );
    return (
      <span key={i}><button type="button" className="lb-w lb-gw" onMouseEnter={(e) => tip.show(e.currentTarget, content)} onMouseLeave={tip.hide}
        onClick={(e) => { tip.hide(); onOpen({ t: w.replace(/[.,;·:!?“”"]/g, '') }, e.currentTarget, x); }}>{w}</button> </span>
    );
  });
}

// A Coptic word: point at it (with a mouse) for its meaning, tap it for its parts, each with the dictionary's sense.
// With "English under words" on, a short word-by-word English sits under it.
function CopticWord({ w, onOpen, tip, under }) {
  if (!w.p?.length || w.p.every((x) => x[1] === 'PUNCT')) return <span className="lb-w gap">{w.t}</span>;
  const g = shortGloss(w.p);
  const content = (
    <>
      <div className="tip-e">{g ? `“${g}”` : <i>no entry</i>}</div>
      <div>{w.p.filter((x) => x[1] !== 'PUNCT').map(([lem, , gl], i) => <div key={i}><span className="lb-cop">{lem}</span> {(gl || '').split(/[;…]/)[0]}</div>)}</div>
    </>
  );
  return (
    <button type="button" className={`lb-w${under ? ' lb-iw' : ''}`} onMouseEnter={(e) => tip?.show(e.currentTarget, content)} onMouseLeave={tip?.hide}
      onClick={(e) => { tip?.hide(); onOpen(w, e.currentTarget); }}>
      {under ? <><span className="lb-iw-o">{w.t}</span><span className="lb-iw-e" lang="en">{g || '·'}</span></> : w.t}
    </button>
  );
}

function Gloss({ at, onClose }) {
  const box = useRef(null);
  const [pos, setPos] = useState(null);
  useEffect(() => {
    const r = at.el.getBoundingClientRect();
    const W = Math.min(320, innerWidth - 24);
    setPos({ top: r.bottom + 8, left: Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2)), width: W });
    const away = (e) => { if (!box.current?.contains(e.target) && e.target !== at.el) onClose(); };
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    const y0 = scrollY;
    const gone = () => { if (Math.abs(scrollY - y0) > 40) onClose(); }; // a nudge isn't leaving
    document.addEventListener('pointerdown', away);
    addEventListener('keydown', esc);
    addEventListener('scroll', gone, { passive: true });
    return () => { document.removeEventListener('pointerdown', away); removeEventListener('keydown', esc); removeEventListener('scroll', gone); };
  }, [at, onClose]);
  if (!pos) return null;
  if (at.gk) {
    const [lem, g, gram] = at.gk;
    return createPortal(
      <div ref={box} className="lb-gloss" role="dialog" aria-label={`The word ${at.w.t}`} style={pos}>
        <b lang="grc">{at.w.t}</b> <span className="lb-pron">{pronounce(at.w.t)}</span>
        <ul>
          <li>{lem ? <span lang="grc" className="lb-lem">{lem}</span> : <i>no dictionary form</i>} {g ? `“${g}”` : lem ? <i>no meaning yet</i> : null}</li>
          {gram && <li><small>{gram}</small></li>}
        </ul>
        <p>Grammar from an automatic analysis, which can be wrong; meanings from the STEPBible lexicon.</p>
      </div>, document.body,
    );
  }
  return createPortal(
    <div ref={box} className="lb-gloss" role="dialog" aria-label={`The word ${at.w.t}`} style={pos}>
      <b className="lb-cop">{at.w.t}</b>
      <ul>
        {at.w.p.map(([lem, , g, greek], i) => (
          <li key={i}><span className="lb-cop">{lem}</span> {g || <i>no entry</i>}{greek && <small> · from Greek</small>}</li>
        ))}
      </ul>
      <p>Senses from the Coptic Dictionary Online; which one fits depends on the sentence.</p>
    </div>, document.body,
  );
}

// The manuscript's page numbers, kept in a translation's text as ⟦8⟧: small and quiet, beside the words.
function pageMarks(t) {
  if (!t || !t.includes('⟦')) return t;
  return t.split(/⟦(\d+)⟧\s*/).map((x, i) => (i % 2 ? <span key={i} className="lib-pg" title={`Page ${x} of the manuscript`}>{x}</span> : x));
}

// A subtitle that only repeats the title ("The Gospel of Mary" under "Gospel of Mary") is left off.
const bare = (t) => t.toLowerCase().replace(/^(the|on the)\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();
const sameName = (a, c) => bare(a) === bare(c);

export default function LibraryReader({ route, go, prefs, setPrefs }) {
  const b = libBySlug(route.lib);
  const { data, error } = useJson(b?.ready ? `library/${b.slug}.json` : null);
  const wantOrig = prefs.liblang === 'or' && !!data?.lang; // English only where no open original is to be had
  useCopticFont(data?.lang === 'cop'); // the language button shows its Coptic name too
  const [gloss, setGloss] = useState(null);
  const phone = useMedia(PHONE);
  useOriginalReset(data?.lang ?? null, wantOrig, () => setPrefs({ liblang: 'en' }));
  // Phones: the language lives in the Text sheet instead of on the page.
  useLanguageControl(phone && data?.lang ? {
    options: [{ id: 'en', label: 'English', sub: 'Translation' }, { id: 'or', label: LANG[data.lang], lang: data.lang === 'gk' ? 'grc' : 'cop', sub: data.lang === 'gk' ? 'Greek' : 'Coptic', className: data.lang === 'cop' ? 'lb-cop-btn' : undefined }],
    value: wantOrig ? 'or' : 'en', set: (liblang) => setPrefs({ liblang }),
    under: wantOrig && data.lang === 'cop' ? { checked: !!prefs.copunder, set: (copunder) => setPrefs({ copunder }) } : null,
  } : null);
  const tip = useTooltip();
  // Thomas beside the Gospels: one saying open at a time, its shared words marked.
  const [cmp, setCmp] = useState(null);
  const [shared, setShared] = useState(null);
  const [pick, setPick] = useState(null); // a shared word, lit up everywhere
  const { data: parIndex } = useJson(route.lib === 'gospel-of-thomas' ? 'parallels/index.json' : null);
  useEffect(() => { setCmp(null); setShared(null); }, [route.lib]);
  // Listen: a computer voice reads the English, from the saying on screen.
  const [listen, setListen] = useState(null);
  // Computers, as in the Bible's reader: the language (and "English under words" in the Coptic) by the search in the
  // tool bar; Share and Aa at its far right; Listen beside the title, joining Share once the title scrolls away.
  const headRef = useRef(null);
  const [inBar, setInBar] = useState(false);
  const [bar, setBar] = useState({ lang: null, right: null });
  useLayoutEffect(() => {
    const lang = !phone ? document.getElementById('bar-lang') : null;
    const right = !phone ? document.getElementById('bar-reading') : null;
    if (lang !== bar.lang || right !== bar.right) setBar({ lang, right });
  });
  useEffect(() => {
    const h = headRef.current;
    if (phone || !h) { setInBar(false); return undefined; }
    const io = new IntersectionObserver(([e]) => setInBar(!e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: '-60px 0px 0px 0px' });
    io.observe(h);
    return () => io.disconnect();
  });
  const clockLine = useSyncExternalStore(subscribeMini, getPlayerClock, () => '');
  const sounding = useSyncExternalStore(subscribeNowPlaying, getNowPlaying, () => null) != null;
  useEffect(() => { setListen(null); }, [route.lib]); // the player carries on from chapter to chapter
  // Audio carried over from another book (the player was playing when you opened this one): start this book from
  // the top, or say there's no audio for it yet, where the player would be.
  const [noAudio, setNoAudio] = useState(null);
  useEffect(() => {
    if (!b) return;
    if (b.ready && !data) return; // wait for the book
    if (!listen && audioBus.take()) { if (data?.audio) setListen({ from: null }); else setNoAudio(b.name); }
  }, [data, b?.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  const onScreen = () => {
    const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 0;
    const el = [...document.querySelectorAll('.lib-text [id^="lv"]')].find((x) => x.getBoundingClientRect().bottom > top + 80);
    return el ? el.id : null;
  };
  const chapter = route.chapter ?? 1;
  const ch = data?.chapters.find((c) => c.n === chapter) ?? data?.chapters[0];
  // A part with no original (the Song of the Three) shows its English even when the original is chosen.
  const orig = wantOrig && !!ch?.verses.some((v) => v.or);
  const sayings = data?.unit === 'saying';

  // Arriving at a verse or saying (Thomas 77), bring it into view.
  useEffect(() => {
    if (!data) return;
    if (!route.from) {
      // A one-page book (its parts under headings, all on one page): a part's number goes to its heading.
      if (data.onePage && chapter > 1) { requestAnimationFrame(() => document.getElementById(`lp${chapter}`)?.scrollIntoView({ block: 'start' })); return; }
      scrollTo(0, 0); return;
    }
    requestAnimationFrame(() => document.getElementById(`lv${route.from}`)?.scrollIntoView({ block: 'start' }));
  }, [data, route.lib, chapter, route.from]);

  if (!b) return <main id="main" className="lib"><p className="failure">There’s no book here by that name.</p></main>;
  if (!b.ready) return <main id="main" className="lib"><h1 className="lib-h">{b.name}</h1><p className="lib-soon">Coming soon to Apocryphal books.</p></main>;
  if (error) return <main id="main" className="lib"><p className="failure">Couldn’t load {b.name}. Check your connection and reload the page.</p></main>;
  if (!data || !ch) return <main id="main" className="lib"><Loader /></main>;

  const about = ABOUT[b.slug];
  const one = !!data.onePage; // short books: every part on one page, under its heading
  const many = data.chapters.length > 1 && !one;
  const at = (c, v) => refToUrl({ tool: 'library', lib: b.slug, chapter: c, from: v ?? null });
  // A book in named parts (Ignatius's letters, Hermas's visions, Susanna and Bel) is titled by the part.
  const parts = data.chapters.every((c) => c.title);
  const title = sayings || one || data.chapters.length < 2 ? b.name : parts ? `${b.name}: ${ch.title}` : `${b.name} ${chapter}`;
  const text = (v) => (orig
    ? (data.lang === 'cop'
      ? <span lang="cop" className={`lb-cop${prefs.copunder ? ' lb-under' : ''}`}>{v.or.map((w, i) => <span key={i}><CopticWord w={w} tip={tip} under={!!prefs.copunder} onOpen={(ww, el) => setGloss({ w: ww, el })} /> </span>)}</span>
      : v.la ? <span lang="la" className="lib-la">{v.or}</span>
      : v.g ? <span lang="grc"><GreekWords text={v.or} g={v.g} tip={tip} onOpen={(w, el, gk) => setGloss({ w, el, gk })} /></span>
      : <span lang="grc">{v.or}</span>)
    : (v.paras ? v.paras.map((p, i) => <span key={i} className="lb-para">{cmp === v.v && shared ? <Marked text={p} shared={shared} pick={pick} onPick={setPick} /> : p} </span>) : pageMarks(v.en)));
  // A verse in a book of chapters; in a one-page book its number isn't a link, and the parts restart the count.
  const verseEl = (v, c = ch) => (
    <span key={v.v} id={one ? `lv${c.n}-${v.v}` : `lv${v.v}`} className={`lib-v${v.v === 0 ? ' lib-greet' : ''}${v.gap ? ' lib-gap' : ''}`}>
      {orig && v.la && !prevLa(v) && <span className="lib-latin">Greek lost; the old Latin translation from here</span>}
      {v.v !== 0 && v.label !== '' && (one ? <span className="vn">{v.label ?? v.v}</span> : <a href={at(chapter, v.v)} className="vn" onClick={listen ? (e) => { e.preventDefault(); dispatchEvent(new CustomEvent('attested:libseek', { detail: `lv${v.v}` })); } : undefined}>{v.label ?? v.v}</a>)}
      {text(v)}
      {v.frag && <sup className="lib-frag" title={data.frags?.[v.frag]}>also in {v.frag}</sup>}{' '}
    </span>
  );
  const prevLa = (v) => { const i = ch.verses.indexOf(v); return i > 0 && !!ch.verses[i - 1].la; };
  const sayText = (v) => (v.paras ? v.paras.join(' ') : v.en);
  const matched = sayings ? ch.verses.filter((v) => v.par).length : 0;
  const toggle = (n) => { setShared(null); setPick(null); setCmp((c) => (c === n ? null : n)); };

  // Listen, like the phone's toolbar pill: playing, the wave and where it is; once listening, a click brings the
  // player back into view and never starts or stops the audio.
  const listenBtn = data.audio && (listen && sounding ? (
    <button type="button" className="pill listen listen-now" onClick={() => setPlayerMini(false)} aria-label={`Show the audio player, ${clockLine}`}>
      <Wave on /><span className="listen-label listen-where">{clockLine}</span>
    </button>
  ) : (
    <button type="button" className="pill listen" aria-pressed={!!listen} onClick={listen ? () => setPlayerMini(false) : () => setListen({ from: scrollY > 300 ? onScreen() : null })} title="Listen to the English">
      <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
      <span className="listen-label">Listen</span>
    </button>
  ));
  return (
    <main id="main" className="lib">
      <header className="lib-head">
        <div className="lib-title-row">
          <h1 className="lib-h" data-large-title ref={headRef}>{title}</h1>
          {!phone && !inBar && listenBtn}
        </div>
        {data.full && sameName(data.full, b.name) ? null : <p className="lib-full">{data.full}</p>}
        <div className="lib-band">
          <span className="lib-out">Outside the canon · {b.shelfName}</span>
          <span>{about.status}</span>
          <span><b>What survives:</b> {about.survives}</span>
        </div>
        <div className="lib-tools">
          {phone ? (<>
            {data.lang ? <div className="seg" role="group" aria-label="Reading language">
            <button type="button" aria-pressed={!wantOrig} onClick={() => setPrefs({ liblang: 'en' })}>English</button>
            <button type="button" aria-pressed={wantOrig} lang={data.lang === 'gk' ? 'grc' : 'cop'} className={data.lang === 'cop' ? 'lb-cop-btn' : undefined}
              title={`The ${LANG_NAME[data.lang]}, the oldest complete text that survives`} onClick={() => setPrefs({ liblang: 'or' })}>{LANG[data.lang]}</button>
          </div> : <span className="lib-eng" title={about?.original ? `No open digital text of the ${about.original} yet` : undefined}>English</span>}
            {listenBtn}
            <ShareButton label={`Share ${title}`} get={() => ({ title: `${title} · Attested`, text: `${title}, from the Apocryphal books in Attested:`, url: shareUrl({ tool: 'library', lib: b.slug, chapter }) })} />
            <TextSettings prefs={prefs} setPrefs={setPrefs} />
          </>) : null}
        </div>
        {!phone && bar.lang && createPortal(<span className="rc-lang">{data.lang ? <div className="seg" role="group" aria-label="Reading language">
            <button type="button" aria-pressed={!wantOrig} onClick={() => setPrefs({ liblang: 'en' })}>English</button>
            <button type="button" aria-pressed={wantOrig} lang={data.lang === 'gk' ? 'grc' : 'cop'} className={data.lang === 'cop' ? 'lb-cop-btn' : undefined}
              title={`The ${LANG_NAME[data.lang]}, the oldest complete text that survives`} onClick={() => setPrefs({ liblang: 'or' })}>{LANG[data.lang]}</button>
          </div> : null}{wantOrig && data.lang === 'cop' && <IlinToggle checked={prefs.copunder} onChange={(copunder) => setPrefs({ copunder })} />}</span>, bar.lang)}
        {!phone && bar.right && createPortal(<span className="rc-page">{inBar && <span className="rc-listen">{listenBtn}</span>}<ShareButton label={`Share ${title}`} get={() => ({ title: `${title} · Attested`, text: `${title}, from the Apocryphal books in Attested:`, url: shareUrl({ tool: 'library', lib: b.slug, chapter }) })} /><TextSettings prefs={prefs} setPrefs={setPrefs} /></span>, bar.right)}
        {wantOrig && data.lang === 'cop' && prefs.copunder && (
          <p className="gm-note">The English under each word is word by word, from the Coptic dictionary’s first sense of each part: a reading aid, not a translation. Tap a word for all its senses.</p>
        )}
        {matched > 0 && !phone && (
          <p className="gm-note">{matched} of the {ch.verses.filter((v) => v.v > 0).length} sayings have something like them in Matthew, Mark, Luke or John. Tap <span className="gm-btn as-text"><GospelBars par={[['mark'], ['matthew'], ['luke']]} /> Gospels</span> on a saying to set them side by side.</p>
        )}
      </header>

      <div className={`text lib-text${sayings ? ' sayings' : ''}${orig ? ` orig-${data.lang}` : ''}`}>
        {chapter === 1 && data.title && <p className="lib-incipit">{orig ? data.title.or : data.title.en}</p>}
        {ch.title && !parts && !one && <h2 className="lib-chtitle">{ch.title}</h2>}
        {one && data.chapters.map((c) => (
          <section key={c.n} id={`lp${c.n}`} className="lib-part">
            <h2 className="lib-chtitle">{c.title}</h2>
            {c.note && <p className="lib-note">{c.note}</p>}
            <div className={data.flow === 'para' ? 'lib-paras' : data.flow === 'poem' ? 'lib-poem' : undefined}>{c.verses.map((v) => verseEl(v, c))}</div>
          </section>
        ))}
        {!one && ch.verses.filter((v) => sayings || (orig ? v.or : v.en)).map((v) => (sayings ? (
          <section key={v.v} id={`lv${v.v}`} className={`lib-saying${cmp === v.v ? ' cmp' : ''}`}>
            {v.v > 0 && <h2><a href={at(1, v.v)} className="vn" title={listen ? 'Read from here' : undefined}
              onClick={listen ? (e) => { e.preventDefault(); dispatchEvent(new CustomEvent('attested:libseek', { detail: `lv${v.v}` })); } : undefined}>{v.v}</a>{v.title && <span>{v.title}</span>}
              {v.frag && <span className="lib-frag" title={data.frags?.[v.frag]}>Greek also in {v.frag}</span>}
              {v.par && (
                <button type="button" className="gm-btn" aria-expanded={cmp === v.v} aria-controls={`gm${v.v}`} onClick={() => toggle(v.v)}
                  title={cmp === v.v ? 'Close the Gospels' : 'Set it beside the Gospels'}>
                  <GospelBars par={v.par} /> Gospels <span aria-hidden="true">{cmp === v.v ? '▴' : '▾'}</span>
                </button>
              )}</h2>}
            <p>{text(v)}</p>
            {cmp === v.v && v.par && (
              <div id={`gm${v.v}`}><GospelMatch par={v.par} index={parIndex} saying={String(v.v)} sayingText={sayText(v)} onShared={setShared} pick={pick} onPick={setPick} /></div>
            )}
          </section>
        ) : (
          verseEl(v)
        )))}
        {data.subscript && (one || chapter === data.chapters.length) && <p className="lib-subscript">{data.subscript}</p>}
        {sayings && data.subtitle && <p className="lib-subscript">{orig ? data.subtitle.or.map((w) => w.t).join(' ') : data.subtitle.en}</p>}
      </div>

      {many && (
        <nav className="lib-nav" aria-label="Chapters">
          {chapter > 1 ? <a href={at(chapter - 1)} onClick={(e) => { e.preventDefault(); go({ tool: 'library', lib: b.slug, chapter: chapter - 1 }); }}>‹ {parts ? data.chapters[chapter - 2].title : `${b.name} ${chapter - 1}`}</a> : <span />}
          {chapter < data.chapters.length && <a href={at(chapter + 1)} onClick={(e) => { e.preventDefault(); go({ tool: 'library', lib: b.slug, chapter: chapter + 1 }); }}>{parts ? data.chapters[chapter].title : `${b.name} ${chapter + 1}`} ›</a>}
        </nav>
      )}
      {/* Where each text comes from, under what license, and what we changed. */}
      <footer className="lib-credits" aria-label="Sources">
        <h2>Sources</h2>
        <ul>
          {(data.sources ?? []).map((x) => (
            <li key={x.part}>
              <b>{x.part}:</b> {x.url ? <a href={x.url}>{x.name}</a> : x.name}.{' '}
              {x.licenseUrl ? <a href={x.licenseUrl}>{x.license}</a> : x.license}.
              {x.note && <> {x.note}</>}{x.changes && <> <i>Changed:</i> {x.changes}</>}
            </li>
          ))}
        </ul>
        {data.audio && <p>Listen: {data.audio.credit}</p>}
        {data.dataLicense && <p>This book’s data file for Attested, adapted from the sources above, is shared under <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>.</p>}
      </footer>
      {gloss && <Gloss at={gloss} onClose={() => setGloss(null)} />}
      {phone && (
        <PhoneToolbar
          prev={many && chapter > 1 ? { label: parts ? data.chapters[chapter - 2].title : `${b.name} ${chapter - 1}`, go: () => go({ tool: 'library', lib: b.slug, chapter: chapter - 1 }) } : null}
          next={many && chapter < data.chapters.length ? { label: parts ? data.chapters[chapter].title : `${b.name} ${chapter + 1}`, go: () => go({ tool: 'library', lib: b.slug, chapter: chapter + 1 }) } : null}
          listen={data.audio ? { on: !!listen, toggle: () => setListen((l) => (l ? null : { from: scrollY > 300 ? onScreen() : null })) } : null}
          share={{ label: `Share ${title}`, get: () => ({ title: `${title} · Attested`, text: `${title}, from the Apocryphal books in Attested:`, url: shareUrl({ tool: 'library', lib: b.slug, chapter }) }) }} />
      )}
      <Tooltip state={tip.state} />
      {noAudio && !(listen && data.audio) && <NoAudio label={noAudio} onClose={() => setNoAudio(null)} />}
      {listen && data.audio && <PlayerFloat />}
      {listen && data.audio && (
        <LibNarrator audio={data.audio} slug={b.slug} chapter={chapter} from={listen.from} onClose={() => setListen(null)} title={b.name}
          onNext={(c) => go({ tool: 'library', lib: b.slug, chapter: c })}
          onStep={(dir) => {
            // A chapter on, or into the next book on the shelves (the previous one from its start).
            const n = data.chapters?.length ?? 1;
            if (chapter + dir >= 1 && chapter + dir <= n) { go({ tool: 'library', lib: b.slug, chapter: chapter + dir }); return true; }
            const list = SHOWN.flatMap((sh) => sh.books).filter((x) => x.ready);
            const t = list[list.findIndex((x) => x.slug === b.slug) + dir];
            if (!t) return false;
            go({ tool: 'library', lib: t.slug, chapter: 1 });
            return true;
          }}
          label={(id) => {
            const n = id ? Number(id.split('-').pop().replace('lv', '')) : null;
            if (sayings) return n ? `Saying ${n}` : 'Prologue';
            if (one) { const c = id && data.chapters.find((x) => `lv${x.n}` === id.split('-')[0]); return c?.title ?? b.name; }
            return parts ? ch.title : n ? `Chapter ${chapter}, verse ${n}` : `Chapter ${chapter}`;
          }} />
      )}
    </main>
  );
}
