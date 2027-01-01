import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { subscribeMini, getMini, getPlayerClock, subscribeNowPlaying, getNowPlaying, setPlayerMini, autoScrolling, endAutoScroll } from '../lib/voice.js';
import { Wave } from '../lib/playerShape.jsx';
import TextSettings from './TextSettings.jsx';
import ShareButton from './ShareButton.jsx';
import { aboutUrl } from '../lib/reference.js';

// Phones, in the readers: a slim navigation bar whose left side is the place you're reading, in a pill that opens
// the book drawer (search lives in the drawer), over the page's own large title, which scrolls away; on the right, text size and how it works (which also covers the translation). Once the
// page scrolls under it, the bar turns translucent with a hairline. A toolbar at the bottom holds the chapter's
// actions, and slides away while you read down the page.

const icon = (d, w = 22) => (
  <svg viewBox="0 0 24 24" width={w} height={w} aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export function PhoneNav({ title, prefs, setPrefs, about, info = true, translation = null }) {
  const ref = useRef(null);
  const [inBar, setInBar] = useState(false);
  // Mark the page so the usual top bar and pinned headers step aside, and publish the bar's height for anything
  // pinned under it.
  useEffect(() => {
    document.body.classList.add('pc');
    const set = () => {
      const safe = parseFloat(getComputedStyle(document.body).paddingTop) || 0;
      document.documentElement.style.setProperty('--top', `${Math.floor(ref.current?.getBoundingClientRect().height ?? 44) + safe}px`);
    };
    set();
    const ro = new ResizeObserver(set);
    ro.observe(ref.current);
    return () => { ro.disconnect(); document.body.classList.remove('pc'); };
  }, []);
  // Once the page has scrolled under the bar, the bar turns translucent; once the page's large title has gone under
  // it too, the title grows into the pill beside its icon (until then the pill is the icon alone).
  const [named, setNamed] = useState(false);
  useEffect(() => {
    const on = () => {
      setInBar(scrollY > 4);
      const big = document.querySelector('[data-large-title]');
      const bar = ref.current?.getBoundingClientRect().bottom ?? 44;
      setNamed(!big || !big.offsetParent || big.getBoundingClientRect().bottom < bar + 4);
    };
    on();
    const t = setTimeout(on, 300);
    addEventListener('scroll', on, { passive: true });
    return () => { clearTimeout(t); removeEventListener('scroll', on); };
  }, [title]);
  const books = () => dispatchEvent(new Event('attested:books'));
  return (
    <header ref={ref} className={`pnav${inBar ? ' in-bar' : ''}`}>
      {/* The place you're reading, as a pill: tapping it slides the book list in from the left (the icon's side). */}
      <button type="button" className={`pn-title${named ? ' named' : ''}`} onClick={books} aria-label={`${title}: find and search the other books`}>
        {icon('M4 5.5A1.5 1.5 0 0 1 5.5 4h13A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5zM9.5 4v16', 17)}
        <span aria-hidden={!named}>{title}</span>
      </button>
      <div className="pn-right">
        <TextSettings prefs={prefs} setPrefs={setPrefs} translation={translation} />
        {/* How it works: on every book, the Bible's and the other writings'. */}
        {info && (
          <a className="pn-btn" href={aboutUrl(about)} aria-label="How it works">
            {icon('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.6v.4')}
          </a>
        )}
      </div>
    </header>
  );
}

// The bottom toolbar: previous, listen, share, next. It hides while you scroll down to read and comes back when
// you scroll up, or reach the end; while the audio player is open it gives the bottom of the screen to it.
export function PhoneToolbar({ prev, next, listen, share }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = scrollY;
    const on = () => {
      const y = scrollY;
      if (autoScrolling()) { last = y; return; } // the player following the reading, not the reader
      const end = y + innerHeight >= document.documentElement.scrollHeight - 80;
      if (end || y < 80) setHidden(false);
      else if (y > last + 6) setHidden(true);
      else if (y < last - 6) setHidden(false);
      last = y;
    };
    const yours = () => endAutoScroll();
    addEventListener('scroll', on, { passive: true });
    addEventListener('touchstart', yours, { passive: true });
    addEventListener('wheel', yours, { passive: true });
    addEventListener('keydown', yours);
    return () => { removeEventListener('scroll', on); removeEventListener('touchstart', yours); removeEventListener('wheel', yours); removeEventListener('keydown', yours); };
  }, []);
  const mini = useSyncExternalStore(subscribeMini, getMini, () => false);
  const clockLine = useSyncExternalStore(subscribeMini, getPlayerClock, () => '');
  const sounding = useSyncExternalStore(subscribeNowPlaying, getNowPlaying, () => null) != null;
  // Hiding the player brings the whole toolbar back into view, so the Listen pill is plainly there for later.
  useEffect(() => { if (mini) setHidden(false); }, [mini]);
  if (listen?.on && !mini) return null;
  return (
    <nav className={`ptool${hidden ? ' hidden' : ''}`} aria-label="Chapter">
      <button type="button" className="pt-btn" disabled={!prev} onClick={prev?.go} aria-label={prev ? `Previous: ${prev.label}` : 'No previous chapter'}>
        {icon('M15 5l-7 7 7 7', 24)}
      </button>
      {listen?.on && mini ? (
        // The player hidden. Playing: the wave and where it is. Paused: Listen again (it keeps its place). Either way a
        // tap brings the player back; nothing starts or stops from here.
        sounding ? (
          <button type="button" className="pt-btn pt-listen pt-mini" onClick={() => setPlayerMini(false)} aria-label={`Show the audio player, ${clockLine}`}>
            <Wave on /><span>{clockLine}</span>
          </button>
        ) : (
          <button type="button" className="pt-btn pt-listen" onClick={() => setPlayerMini(false)} aria-label="Listen">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
            <span aria-hidden="true">Listen</span>
          </button>
        )
      ) : listen ? (
        <button type="button" className="pt-btn pt-listen" onClick={listen.toggle} aria-label={listen.label ?? 'Listen'}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
          <span aria-hidden="true">Listen</span>
        </button>
      ) : <span className="pt-gap" />}
      {share ? <ShareButton className="pt-btn pt-share" label={share.label} get={share.get} /> : <span className="pt-gap" />}
      <button type="button" className="pt-btn" disabled={!next} onClick={next?.go} aria-label={next ? `Next: ${next.label}` : 'No next chapter'}>
        {icon('M9 5l7 7-7 7', 24)}
      </button>
    </nav>
  );
}

// The player hidden: a floating button at the bottom left that shows what the toolbar's pill shows (the moving wave
// and where it is, or Listen when paused). A tap brings the player back; it never starts or stops anything. On
// phones it appears only once the toolbar has scrolled away; on computers it is always there while the player hides.
export function PlayerFloat() {
  const mini = useSyncExternalStore(subscribeMini, getMini, () => false);
  const clockLine = useSyncExternalStore(subscribeMini, getPlayerClock, () => '');
  const sounding = useSyncExternalStore(subscribeNowPlaying, getNowPlaying, () => null) != null;
  if (!mini) return null;
  return (
    <button type="button" className={`nar-float${sounding ? ' on' : ''}`} onClick={() => setPlayerMini(false)}
      aria-label={sounding ? `Show the audio player, ${clockLine}` : 'Show the audio player'}>
      {sounding ? <><Wave on /><span>{clockLine}</span></> : <>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
        <span>Listen</span></>}
    </button>
  );
}
