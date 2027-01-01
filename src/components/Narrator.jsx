import AudioPills, { VOICES, RatePill } from './AudioPills.jsx';
import { preferredVoice, setPreferredVoice, voiceOrder, audioBus, setNowPlaying, setPlayerMini, setPlayerClock, subscribeMini, getMini, markAutoScroll } from '../lib/voice.js';
import { ambience, ARTWORK } from '../lib/ambience.js';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePlayerShape, PrevIcon, NextIcon, Wave } from '../lib/playerShape.jsx';
import { neighbor } from '../data/order.js';
import { readingVerse, verseOnScreen } from '../lib/readingVerse.js';
import { useJson } from '../hooks/useData.js';
import { LIB_AUDIO_BASE, audioSrc, chapterLabel, verseLabel } from '../data/books.js';

const pad = (n) => String(n).padStart(2, '0');
const clock = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}` : '0:00');

// The audio reader: Bob Souer's public-domain BSB narration, with the verse (and, in English,
// the phrase) being read highlighted in the text, and the page following along.
// Timings come from pipeline/audio_align.py. Tapping a verse number jumps the audio there.
// The voice: Bob Souer, or one of the six computer voices where they're recorded (scripts/library/tts.py --bible):
// their MP3s on the audio server under library/bible/<voice>/, their timings in data/audio-voices/<voice>/<book>.json.
// Bob: the one person reading, so his row says so plainly; his credit lives behind the row's info icon.
const SOUER = { id: 'souer', name: 'Bob', accent: 'American', sound: 'actual human', note: 'American · actual human',
  info: <>Read by Bob Souer, a professional narrator, recording the Berean Standard Bible. His narration is free to share (public domain), from <a href="https://biblehub.com/downloads.htm" target="_blank" rel="noopener">Bible Hub</a>. The verse highlight is timed by speech recognition, so it can run a moment early or late.</> };

const SHEETS = '.panel, .narrator, .os-sheet, .dlg, .ts-drop, .pb-sheet, .bp-pop, .ap-sheet';

const savedRate = () => { try { const r = Number(localStorage.getItem('attested-rate')); return r >= 0.5 && r <= 2 ? r : 1; } catch { return 1; } };

export default function Narrator({ book, chapter, go, seek, onClose, onPlaying, onStop, onVerse }) {
  const audio = useRef(null);
  // Your preferred voice, or the nearest one recorded for this book (Bob Souer reads every book).
  const [pref, setPref] = useState(preferredVoice);
  const [missing, setMissing] = useState(() => new Set()); // `${book}/${voice}` not recorded
  const vid = voiceOrder('souer', pref).find((id) => id === 'souer' || !missing.has(`${book.slug}/${id}`)) ?? 'souer';
  const ai = vid !== 'souer' ? vid : null;
  const aiPath = ai ? `audio-voices/${ai}/${book.slug}.json` : null;
  const aiBook = useJson(aiPath);
  const aiCh = aiBook.path === aiPath ? aiBook.data?.[String(chapter)] : null;
  useEffect(() => { // not recorded in that voice (the file, or this chapter): Bob Souer reads, and the picker says so
    if (ai && (aiBook.error || (aiBook.path === aiPath && aiBook.data && !aiBook.data[String(chapter)]))) setMissing((m) => new Set(m).add(`${book.slug}/${ai}`));
  }, [ai, aiBook.error, aiBook.data, aiBook.path, aiPath, chapter, book.slug]);
  const useAi = !!(ai && aiCh);
  // A newly chosen voice's file still loading: hold everything as it is (not a moment of Bob Souer in between).
  const pending = !!(ai && aiBook.path !== aiPath && !aiBook.error);
  const timingsPath = `audio/${book.slug}-${pad(chapter)}.json`;
  const loaded = useJson(useAi || pending ? null : timingsPath);
  // Only this chapter's timings: never the previous chapter's while the new ones load.
  const timings = { data: pending ? null : useAi ? aiCh : loaded.path === timingsPath ? loaded.data : null };
  // Bob Souer's chapters open with about two seconds of quiet: start each one where his voice does, so it begins at once.
  const starts = useJson('audio/starts.json').data;
  const shownVoice = useAi ? ai : 'souer';
  const jump = useRef(null); // a new voice picks up at the verse the old one was reading
  const pickVoice = (id) => {
    setPreferredVoice(id); // chosen by hand: your voice from now on, wherever it's recorded
    setMissing((m) => { const n = new Set(m); n.delete(`${book.slug}/${id}`); return n; });
    if (id === vid) { setPref(id); return; }
    jump.current = { v: verse, play: !audio.current?.paused };
    setPref(id);
  };
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  // Phones: shrunk into the toolbar, the player keeps playing out of sight; the toolbar's pill shows where it is.
  const isMini = useSyncExternalStore(subscribeMini, getMini, () => false);
  const swipe = useRef(null);
  useEffect(() => () => { setPlayerMini(false); setPlayerClock(''); }, []);
  const [rate, setRate] = useState(savedRate); // the speed you last chose, kept between visits
  useEffect(() => { try { localStorage.setItem('attested-rate', String(rate)); } catch { /* this visit only */ } }, [rate]);
  const [busy, setBusy] = useState(false); // asked to play, still fetching: a spinner on the play button
  const autoplay = useRef(true); // opening the player starts it; finishing a chapter carries on
  const userScrolled = useRef(0);
  // Back and forward: the chapter before or after, in Bible order, into the next book at a book's end (like tracks on
  // an album); it keeps playing.
  const step = (dir) => { const n = neighbor(book, chapter, dir, 'canon'); if (!n) return; autoplay.current = true; go({ tool: 'text', ...n }); };
  const lastSrc = useRef(null);
  const src = pending && lastSrc.current ? lastSrc.current : useAi ? `${LIB_AUDIO_BASE}bible/${ai}/${book.slug}-${pad(chapter)}.mp3` : audioSrc(book, chapter);
  lastSrc.current = src;
  const [verse, setVerse] = useState(null);
  // The hidden player's pill: where it is (the verse once it's known) and the time.
  // Short, as a reference is written ("Mk 1:5 · 0:42"), so it fits the Listen pill on a phone's toolbar and the computer's bar.
  const alias = book.aliases?.[0];
  const shortName = !alias || ['acts', 'titus', 'jude'].includes(book.slug) ? book.name : alias.replace(/\b[a-z]/g, (c) => c.toUpperCase());
  const clockLine = `${shortName}${book.chapters > 1 || verse ? ' ' : ''}${book.chapters > 1 ? chapter : ''}${verse ? `${book.chapters > 1 ? ':' : ''}${verse}` : ''} · ${clock(time)}`;
  useEffect(() => { setPlayerClock(clockLine); }, [clockLine]);
  useEffect(() => { onVerse?.(verse); }, [verse]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setNowPlaying(playing ? `b:${book.slug}` : null); }, [playing, book.slug]);
  useEffect(() => () => setNowPlaying(null), []);

  // Whether audio is actually coming out: a new src stops the old one without a pause event,
  // so this is kept by hand and checked when the chapter changes.
  const live = useRef(false);
  const show = (on) => { live.current = on; setPlaying(on); onPlaying?.(on); ambience.playing(on); audioBus.playing(on); };

  // New chapter (by the arrows, the menus, a tour or the end of the last one): start it from the
  // top, playing if the old one was. A layout effect, so it runs before the old audio's events.
  useLayoutEffect(() => {
    const a = audio.current;
    a.playbackRate = rate;
    setTime(0);
    setVerse(null); // the intro ("Mark, chapter 6") plays before verse 1: show just the chapter until then
    // A change of voice: its own jump (below) sets the place and plays, so nothing starts from the top here.
    if (jump.current) { autoplay.current = false; return; }
    if (autoplay.current || live.current) a.play().catch(() => show(false));
    else show(false);
    autoplay.current = false;
  }, [src]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { audio.current.playbackRate = rate; }, [rate]);
  useEffect(() => { audioBus.take(); }, []); // a carried-over start is used up by this player
  // Gone: the background sound stops with it; gone while playing (another book opened), the next reader picks up.
  useEffect(() => () => { ambience.playing(false); audioBus.leaving(); }, []);

  // Highlight what's being read, and follow it down the page.
  useEffect(() => {
    const v = timings.data?.v;
    if (!v) return undefined;
    let raf = 0;
    let lastVerse = null;
    let lastChunk = null;
    // The text reflowing under you (a new text size or font, the other language, English under the words) moves the
    // verse being read without your scrolling: look for it again and bring it back into view.
    let reflow = false;
    let h = document.body.offsetHeight;
    const ro = new ResizeObserver(() => {
      const nh = document.body.offsetHeight;
      if (nh !== h && !audio.current.paused) reflow = true;
      h = nh;
    });
    ro.observe(document.body);
    const tick = () => {
      const t = audio.current.currentTime;
      setTime(t);
      let lo = 0, hi = v.length - 1, k = -1;
      while (lo <= hi) { const mid = (lo + hi) >> 1; if (v[mid][1] <= t) { k = mid; lo = mid + 1; } else hi = mid - 1; }
      const cur = k >= 0 ? v[k] : null;
      // A verse can be split in pieces (a quotation set off mid-verse), so mark every piece.
      const vEls = cur ? [...document.querySelectorAll(`.text [data-v="${cur[0]}"]`)] : [];
      const vEl = vEls[0] ?? null;
      if (vEl !== lastVerse || reflow) {
        reflow = false;
        document.querySelectorAll('.text .speaking').forEach((el) => el.classList.remove('speaking'));
        vEls.forEach((el) => el.classList.add('speaking'));
        lastVerse = vEl;
        setVerse(cur?.[0] ?? null);
        if (vEl && Date.now() - userScrolled.current > 4000) {
          const r = vEl.getBoundingClientRect();
          const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 0;
          // What you can see of the text: under the header, above the player, and above a panel open over the
          // bottom of the screen (phones), so the verse read aloud comes up into view there too.
          let bottom = (document.querySelector('.narrator')?.getBoundingClientRect().top ?? innerHeight - 110) - 16;
          const pane = document.querySelector('.panel.open');
          const pr = pane && getComputedStyle(pane).position === 'fixed' ? pane.getBoundingClientRect() : null;
          if (pr && pr.top < bottom) bottom = pr.top - 16;
          if (r.top < top + 90 || r.bottom > bottom) { markAutoScroll(); scrollTo({ top: scrollY + r.top - top - Math.max(24, Math.min(90, (bottom - top - r.height) / 3)), behavior: 'smooth' }); }
        }
      }
      let ci = -1;
      if (cur) cur[3].forEach((s, i) => { if (s != null && s <= t) ci = i; });
      const cEl = cur && ci >= 0 ? document.querySelector(`.text [data-v="${cur[0]}"] [data-ci="${ci}"]`) : null;
      if (cEl !== lastChunk) {
        lastChunk?.classList.remove('speaking-word');
        cEl?.classList.add('speaking-word');
        lastChunk = cEl;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.querySelectorAll('.text .speaking').forEach((el) => el.classList.remove('speaking'));
      lastChunk?.classList.remove('speaking-word');
    };
  }, [timings.data]);

  // After a change of voice: back to the verse that was being read.
  useEffect(() => {
    const j = jump.current;
    if (!j || !timings.data) return;
    jump.current = null;
    const row = j.v != null && timings.data.v.find((x) => x[0] === j.v);
    const a = audio.current;
    const go2 = () => { if (row) a.currentTime = row[1]; if (j.play) a.play().catch(() => {}); };
    if (a.readyState >= 1) go2(); else a.addEventListener('loadedmetadata', go2, { once: true });
  }, [timings.data]);

  // Your own scrolling pauses the follow-along for a few seconds.
  useEffect(() => {
    // Scrolling inside a panel, sheet or menu (dragging the text-size slider, say) isn't scrolling the text.
    const mark = (e) => { if (!e.target.closest?.(SHEETS)) userScrolled.current = Date.now(); };
    addEventListener('wheel', mark, { passive: true });
    addEventListener('touchmove', mark, { passive: true });
    return () => { removeEventListener('wheel', mark); removeEventListener('touchmove', mark); };
  }, []);

  // "Listen from here" in the verse menu: start at that verse once its timings are in.
  // Or, reopening the player where it was stopped, at that moment.
  // Set the place once the file knows its length (set before then, it can be lost), then play.
  const startAt = (t) => { const a = audio.current; const go2 = () => { a.currentTime = t; a.play().catch(() => {}); }; if (a.readyState >= 1) go2(); else a.addEventListener('loadedmetadata', go2, { once: true }); };
  // A start point is for the chapter it was asked in, and used once: another chapter or book starts at the top.
  const sought = useRef({ n: null, src: null, done: false });
  useEffect(() => {
    if (!seek) return;
    if (sought.current.n !== seek.n) sought.current = { n: seek.n, src, done: false };
    const s = sought.current;
    if (s.done || s.src !== src) return;
    if (seek.t != null) {
      s.done = true;
      startAt(seek.t);
      return;
    }
    const row = timings.data?.v.find((x) => x[0] === seek.v);
    if (!row) return;
    s.done = true;
    startAt(row[1]);
  }, [seek, timings.data, src]);

  // A chapter started from its top skips the quiet before the voice (a start point asked for goes its own way).
  useEffect(() => {
    const lead = !useAi && starts?.[`${book.slug}-${pad(chapter)}`];
    if (!lead) return undefined;
    const a = audio.current;
    const skip = () => {
      const s = sought.current;
      if (s.src === src && !s.done) return;
      if (a.currentTime < 0.05) a.currentTime = lead;
    };
    if (a.readyState >= 1) skip();
    a.addEventListener('loadedmetadata', skip);
    a.addEventListener('play', skip);
    return () => { a.removeEventListener('loadedmetadata', skip); a.removeEventListener('play', skip); };
  }, [src, starts, useAi, book.slug, chapter]);

  // When the player goes away (closed, or the tab changed), say where it stopped.
  const stopRef = useRef(onStop);
  stopRef.current = onStop;
  useEffect(() => {
    const a = audio.current;
    return () => { a.pause(); stopRef.current?.(a.currentTime); };
  }, []);

  useEffect(() => {
    document.documentElement.classList.add('has-player');
    return () => document.documentElement.classList.remove('has-player');
  }, []);

  const toggleRef = useRef(null);
  // The header's play/pause button (phones) talks to the player through this event.
  useEffect(() => {
    const pp = () => toggleRef.current();
    addEventListener('attested:playpause', pp);
    return () => removeEventListener('attested:playpause', pp);
  }, []);

  // Lock-screen and headphone controls.
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: chapterLabel(book, chapter), artist: `${shownVoice === 'souer' ? 'Bob' : VOICES.find((x) => x.id === shownVoice)?.name} · Attested`, album: 'Berean Standard Bible', artwork: ARTWORK });
    const a = audio.current;
    navigator.mediaSession.setActionHandler('play', () => a.play());
    navigator.mediaSession.setActionHandler('pause', () => a.pause());
    navigator.mediaSession.setActionHandler('seekbackward', () => { a.currentTime -= 10; });
    navigator.mediaSession.setActionHandler('seekforward', () => { a.currentTime += 10; });
    navigator.mediaSession.setActionHandler('previoustrack', neighbor(book, chapter, -1, 'canon') ? () => step(-1) : null);
    navigator.mediaSession.setActionHandler('nexttrack', neighbor(book, chapter, 1, 'canon') ? () => step(1) : null);
  }, [book, chapter, go, shownVoice]);

  const ended = () => {
    if (chapter < book.chapters) { autoplay.current = true; go({ tool: 'text', book, chapter: chapter + 1 }); }
    else setPlaying(false);
  };
  // Resuming after scrolling away from the verse being read: start at the verse on screen instead.
  const resumeHere = () => {
    const here = readingVerse();
    if (!here || (verse != null && verseOnScreen(verse))) return;
    const row = timings.data?.v.find((x) => String(x[0]) === String(here));
    if (row) audio.current.currentTime = row[1];
  };
  toggleRef.current = () => toggle();
  const toggle = () => {
    if (audio.current.paused) { resumeHere(); audio.current.play(); } else audio.current.pause();
  };
  const duration = timings.data?.d ?? audio.current?.duration;

  // Its height, shared with the sheets above it and the room left under the text.
  const box = useRef(null);
  usePlayerShape(box);
  return (
    <div ref={box} className={`narrator${isMini ? ' mini' : ''}`} role="region" aria-label="Audio reader"
      // Phones: swiping the player down hides it, like the ⌄ button (the slider and the menus keep their own drags).
      onTouchStart={(e) => { swipe.current = e.target.closest('input, .ap-sheet') ? null : e.touches[0].clientY; }}
      onTouchEnd={(e) => { const y0 = swipe.current; swipe.current = null; if (y0 != null && e.changedTouches[0].clientY - y0 > 50) setPlayerMini(true); }}>
      <audio
        ref={audio}
        src={src}
        preload="auto"
        onPlay={() => { show(true); if (audio.current.readyState < 3) setBusy(true); }}
        onWaiting={() => setBusy(true)} onPlaying={() => setBusy(false)} onError={() => setBusy(false)}
        onPause={() => { setBusy(false); if (!audio.current.ended || chapter >= book.chapters) show(false); }}
        onEnded={ended}
      />
      <div className="nar-controls">
        <button type="button" className="nar-btn nar-step" onClick={() => step(-1)} aria-label="Previous chapter" title="Previous chapter"><PrevIcon /></button>
        <button type="button" className={`nar-play${busy ? ' busy' : ''}`} onClick={toggle} aria-label={busy ? 'Loading' : playing ? 'Pause' : 'Play'} aria-busy={busy || undefined}>
          {playing
            ? <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" /><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" /></svg>
            : <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>}
        </button>
        <button type="button" className="nar-btn nar-step" onClick={() => step(1)} aria-label="Next chapter" title="Next chapter"><NextIcon /></button>
      </div>
      <div className="nar-mid">
        <div className="nar-now">
          <b>{verse ? verseLabel(book, chapter, verse) : chapterLabel(book, chapter)}</b>
          <span className="nar-credit"><Wave on={playing} rate={rate} />{shownVoice === 'souer' ? 'Read by Bob Souer' : `Read by ${VOICES.find((x) => x.id === shownVoice)?.name}`}</span>
        </div>
        <input
          className="nar-seek"
          type="range"
          min="0"
          max={duration || 0}
          step="0.1"
          value={time}
          onChange={(e) => { audio.current.currentTime = Number(e.target.value); }}
          aria-label="Position"
          aria-valuetext={`${clock(time)} of ${clock(duration)}`}
          style={{ '--p': duration ? `${(time / duration) * 100}%` : '0%' }}
        />
      </div>
      <span className="nar-time" aria-hidden="true">{clock(time)}</span>
      <span className="nar-dur" aria-hidden="true">{clock(duration)}</span>
      <div className="nar-opts">
        <AudioPills voice={{ id: shownVoice, set: pickVoice, missing: new Set([...missing].filter((k) => k.startsWith(`${book.slug}/`)).map((k) => k.split('/')[1])), human: SOUER }} />
        <RatePill rate={rate} setRate={setRate} />
      </div>
      <button type="button" className="nar-btn nar-min" onClick={() => setPlayerMini(true)} aria-label="Hide the player" title="Hide">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <button type="button" className="nar-btn nar-close" onClick={() => { audioBus.stopped(); onClose(); }} aria-label="Close the audio reader" title="Close">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      </button>
    </div>
  );
}
