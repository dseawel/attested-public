import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { usePlayerShape, PrevIcon, NextIcon, Wave } from '../lib/playerShape.jsx';
import { LIB_AUDIO_BASE } from '../data/books.js';
import AudioPills, { VOICES, voiceFor, RatePill } from './AudioPills.jsx';
import { preferredVoice, setPreferredVoice, voiceOrder, audioBus, setNowPlaying, setPlayerMini, setPlayerClock, subscribeMini, getMini, markAutoScroll } from '../lib/voice.js';
import { ambience, ARTWORK } from '../lib/ambience.js';

const pad = (n) => String(n).padStart(2, '0');
const clock = (s) => (Number.isFinite(s) ? `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}` : '0:00');

// The audio reader for Other writings, read by a computer voice (credited in the book's sources). A book of sayings
// or a one-page book is one file; a book of chapters has a file per chapter, and carries on into the next. Each
// file's `t` says where each verse starts, by the id of its element on the page, which is marked and kept in view.
// Files live on the audio server; one not there yet is looked for in the site's own audio folder.
const savedRate = () => { try { const r = Number(localStorage.getItem('attested-rate')); return r >= 0.5 && r <= 2 ? r : 1; } catch { return 1; } };

export default function LibNarrator({ audio: own, slug, chapter, title, label, from, onNext, onStep, onClose }) {
  const audio = useRef(null);
  // The voice: the listener's choice from the voice picker, else Anna (or the book's own voice where Anna isn't recorded). Another voice than the book's has
  // its timings in data/library/voices/<voice>/<slug>.json and its MP3s under voices/<voice>/ on the audio server.
  const ownVoice = voiceFor(own.voice);
  // Your preferred voice (Anna until you pick one), or the nearest one recorded for this book; the book's own voice
  // always is. Bob Souer reads only the Bible.
  const [pref, setPref] = useState(preferredVoice);
  const [missing, setMissing] = useState(() => new Set()); // `${book}/${voice}` not recorded
  const vid = voiceOrder('anna', pref).filter((id) => id !== 'souer').find((id) => id === ownVoice || !missing.has(`${slug}/${id}`)) ?? ownVoice;
  const [alt, setAlt] = useState(null); // { vid, info } once fetched
  useEffect(() => {
    if (!vid || vid === ownVoice) { setAlt(null); return undefined; }
    let live = true;
    fetch(`./data/library/voices/${vid}/${slug}.json`).then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => { if (live) setAlt({ vid, info: j }); })
      .catch(() => { if (live) { setAlt(null); setMissing((m) => new Set(m).add(`${slug}/${vid}`)); } });
    return () => { live = false; };
  }, [vid, slug, ownVoice]);
  const using = alt && alt.vid === vid ? alt : null;
  const info = using ? using.info : own;
  const shown = using ? vid : ownVoice;
  const [local, setLocal] = useState(false); // the audio server doesn't have it: look in the site's own audio folder
  useEffect(() => setLocal(false), [shown]);
  const base = `${local ? './audio/library/' : LIB_AUDIO_BASE}${using ? `voices/${vid}/` : ''}`;
  const part = info.chapters ? info.chapters[String(chapter)] : info;
  const src = part ? `${base}${part.src}` : null;
  const rows = part?.t ?? [];
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  // Phones: shrunk into the toolbar, the player keeps playing out of sight; the toolbar's pill shows where it is.
  const isMini = useSyncExternalStore(subscribeMini, getMini, () => false);
  const swipe = useRef(null);
  useEffect(() => () => { setPlayerMini(false); setPlayerClock(''); }, []);
  const [rate, setRate] = useState(savedRate); // the speed you last chose, kept between visits
  useEffect(() => { try { localStorage.setItem('attested-rate', String(rate)); } catch { /* this visit only */ } }, [rate]);
  const [at, setAt] = useState(null);
  const [busy, setBusy] = useState(false); // asked to play, still fetching: a spinner on the play button
  // The hidden player's pill: the book, the chapter, and the verse (or saying) once it's known, then the time.
  const atN = /lv\d+$/.test(at ?? '') ? Number(at.match(/(\d+)$/)[1]) : null;
  const clockLine = `${title}${info.chapters ? ` ${chapter}` : ''}${atN ? (info.chapters ? `:${atN}` : ` ${atN}`) : ''} · ${clock(time)}`;
  useEffect(() => { setPlayerClock(clockLine); }, [clockLine]);
  const userScrolled = useRef(0);
  const carry = useRef(true); // start playing: when opened, and when a chapter ends and the next one loads
  const jump = useRef(null); // a new voice picks up at the verse the old one was reading
  const pickVoice = (id) => {
    setPreferredVoice(id); // chosen by hand: your voice from now on, wherever it's recorded
    setMissing((m) => { const n = new Set(m); n.delete(`${slug}/${id}`); return n; });
    if (id !== vid) { jump.current = at; carry.current = !audio.current?.paused; }
    setPref(id);
  };
  useEffect(() => { ambience.playing(playing); audioBus.playing(playing); }, [playing]);
  useEffect(() => { setNowPlaying(playing ? `l:${slug}` : null); }, [playing, slug]);
  useEffect(() => () => setNowPlaying(null), []);
  useEffect(() => { audioBus.take(); }, []); // a carried-over start is used up by this player
  // Gone while playing (another book or the Bible opened): the next reader picks up.
  useEffect(() => () => { ambience.playing(false); audioBus.leaving(); }, []);
  // The lock screen: the book, who reads it, and the logo.
  useEffect(() => {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: info.chapters ? `${title} ${chapter}` : title, artist: `${VOICES.find((v) => v.id === shown)?.name ?? 'Narrator'} · Attested`, album: 'Apocryphal books', artwork: ARTWORK });
  }, [title, chapter, shown]); // eslint-disable-line react-hooks/exhaustive-deps

  const fromUsed = useRef(false);
  // A new file (opened, or the next chapter): from the verse asked for, or the top; playing if it should.
  useLayoutEffect(() => {
    const a = audio.current;
    if (!a || !src) return undefined;
    a.playbackRate = rate;
    if (carry.current) setBusy(true);
    const start = () => {
      // The verse asked for applies to the first chapter only; the next chapter starts at the top.
      const at0 = jump.current ?? (fromUsed.current ? null : from); jump.current = null;
      if (rows.length) fromUsed.current = true;
      const row = at0 && rows.find((x) => x[0] === at0);
      if (row) a.currentTime = row[1];
      if (carry.current) { setBusy(true); a.play().catch(() => { setPlaying(false); setBusy(false); }); }
      carry.current = false;
    };
    if (a.readyState >= 1) start(); else a.addEventListener('loadedmetadata', start, { once: true });
    return () => a.removeEventListener('loadedmetadata', start);
  }, [src]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (audio.current) audio.current.playbackRate = rate; }, [rate]);

  // While it plays, tapping a verse's number reads from there.
  useEffect(() => {
    const seek = (e) => {
      const row = rows.find((x) => x[0] === e.detail);
      if (!row) return;
      audio.current.currentTime = row[1];
      userScrolled.current = 0;
      audio.current.play().catch(() => {});
    };
    addEventListener('attested:libseek', seek);
    return () => removeEventListener('attested:libseek', seek);
  }, [rows]);

  useEffect(() => {
    const mark = (e) => { if (!e.target.closest?.('.panel, .narrator, .os-sheet, .dlg, .ts-drop, .pb-sheet, .bp-pop, .ap-sheet')) userScrolled.current = Date.now(); };
    addEventListener('wheel', mark, { passive: true });
    addEventListener('touchmove', mark, { passive: true });
    let raf = 0, last = null;
    // The text reflowing under you (text size, font, language) moves what's being read: find it again.
    let reflow = false;
    let h = document.body.offsetHeight;
    const ro = new ResizeObserver(() => {
      const nh = document.body.offsetHeight;
      if (nh !== h && audio.current && !audio.current.paused) reflow = true;
      h = nh;
    });
    ro.observe(document.body);
    const tick = () => {
      const t = audio.current?.currentTime ?? 0;
      setTime(t);
      let cur = null;
      for (const row of rows) { if (row[1] <= t + 0.05) cur = row[0]; else break; }
      if (cur !== last || reflow) {
        reflow = false;
        document.querySelectorAll('.lib-text .speaking').forEach((el) => el.classList.remove('speaking'));
        const el = cur ? document.getElementById(cur) : null;
        el?.classList.add('speaking');
        last = cur;
        setAt(cur);
        if (el && Date.now() - userScrolled.current > 4000) {
          const r = el.getBoundingClientRect();
          const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--top')) || 0;
          if (r.top < top + 60 || r.top > Math.min(innerHeight * 0.55, (document.querySelector('.narrator')?.getBoundingClientRect().top ?? innerHeight) - 120)) { markAutoScroll(); scrollTo({ top: scrollY + r.top - top - 90, behavior: 'smooth' }); }
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener('wheel', mark);
      removeEventListener('touchmove', mark);
      document.querySelectorAll('.lib-text .speaking').forEach((el) => el.classList.remove('speaking'));
    };
  }, [rows]);

  const toggle = () => (audio.current.paused ? audio.current.play() : audio.current.pause());
  const ended = () => {
    // A book of chapters carries on into the next one that has audio.
    const next = info.chapters && info.chapters[String(chapter + 1)];
    if (next && onNext) { carry.current = true; onNext(chapter + 1); } else setPlaying(false);
  };
  const duration = part?.d ?? audio.current?.duration;
  // Near the end of a chapter, fetch the next one, so it starts without a pause.
  const nextPart = info.chapters && info.chapters[String(chapter + 1)];
  const warm = useRef(null);
  useEffect(() => {
    if (!nextPart || !duration || duration - time > 30 || warm.current?.dataset.src === nextPart.src) return;
    const a = new Audio();
    a.preload = 'auto';
    a.dataset.src = nextPart.src;
    a.src = `${base}${nextPart.src}`;
    warm.current = a;
  }, [time, duration, nextPart, base]);

  // Its height, shared with the sheets above it and the room left under the text.
  const box = useRef(null);
  usePlayerShape(box);
  // Back and forward: the chapter before or after, or the book before or after on the shelves; it keeps playing.
  const step = (dir) => { if (onStep?.(dir)) carry.current = true; };
  return (
    <div ref={box} className={`narrator${isMini ? ' mini' : ''}`} role="region" aria-label="Audio reader"
      // Phones: swiping the player down hides it, like the ⌄ button (the slider and the menus keep their own drags).
      onTouchStart={(e) => { swipe.current = e.target.closest('input, .ap-sheet') ? null : e.touches[0].clientY; }}
      onTouchEnd={(e) => { const y0 = swipe.current; swipe.current = null; if (y0 != null && e.changedTouches[0].clientY - y0 > 50) setPlayerMini(true); }}>
      {src && (
        <audio ref={audio} src={src} preload="auto" onPlay={() => { setPlaying(true); if (audio.current.readyState < 3) setBusy(true); }} onPause={() => { setPlaying(false); setBusy(false); }} onEnded={ended}
          onWaiting={() => setBusy(true)} onPlaying={() => setBusy(false)}
          onError={() => { setBusy(false); if (!local) { carry.current = true; setLocal(true); } }} />
      )}
      <div className="nar-controls">
        <button type="button" className="nar-btn nar-step" onClick={() => step(-1)} aria-label="Previous chapter" title="Previous chapter"><PrevIcon /></button>
        <button type="button" className={`nar-play${busy ? ' busy' : ''}`} onClick={toggle} disabled={!src} aria-label={busy ? 'Loading' : playing ? 'Pause' : 'Play'} aria-busy={busy || undefined}>
          {playing
            ? <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" /><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" /></svg>
            : <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>}
        </button>
        <button type="button" className="nar-btn nar-step" onClick={() => step(1)} aria-label="Next chapter" title="Next chapter"><NextIcon /></button>
      </div>
      <div className="nar-mid">
        <div className="nar-now">
          <b title={info.credit}>{title}</b>
          <span className="nar-credit"><Wave on={playing} rate={rate} />{part ? label(at) : 'No audio for this chapter yet'}</span>
        </div>
        <input className="nar-seek" type="range" min="0" max={duration || 0} step="0.1" value={time}
          onChange={(e) => { audio.current.currentTime = Number(e.target.value); }}
          aria-label="Position" aria-valuetext={`${clock(time)} of ${clock(duration)}`}
          style={{ '--p': duration ? `${(time / duration) * 100}%` : '0%' }} />
      </div>
      <span className="nar-time" aria-hidden="true">{clock(time)}</span>
      <span className="nar-dur" aria-hidden="true">{clock(duration)}</span>
      <div className="nar-opts">
        <AudioPills voice={{ id: shown, set: pickVoice, missing: new Set([...missing].filter((k) => k.startsWith(`${slug}/`)).map((k) => k.split('/')[1])) }} />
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
