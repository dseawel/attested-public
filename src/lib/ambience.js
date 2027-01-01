// Background sound under the audio reader: recordings, each a seamless loop (music fades out and starts again). It plays through an ordinary looping <audio> element, like the reading itself, so a phone keeps
// playing it with the screen locked or the app in the background. The choice and volume are kept in this browser.
import { useSyncExternalStore } from 'react';
import { AMBIENCE_BASE } from '../data/books.js';

export const ARTWORK = [
  { src: './artwork-512.png', sizes: '512x512', type: 'image/png' },
  { src: './artwork-1024.png', sizes: '1024x1024', type: 'image/png' },
];

// Silence stands on its own, above both lists: it isn't music.
export const SILENCE = { id: 'silence', name: 'Silence' };
export const MUSIC = [
  { id: 'piano', name: 'Piano', file: 'music/piano' },
  { id: 'guitar', name: 'Guitar', file: 'music/guitar' },
  { id: 'bowls', name: 'Singing bowls', file: 'sounds/bowls' },
  { id: 'chant', name: 'Gregorian chant', file: 'music/chant' },
];
export const SOUNDS = [
  { id: 'morning', name: 'Morning', file: 'sounds/morning' },
  { id: 'evening', name: 'Evening', file: 'sounds/evening' },
  { id: 'sea', name: 'By the sea', file: 'sounds/sea' },
  { id: 'rain', name: 'Gentle rain', file: 'sounds/rain' },
  { id: 'vinyl', name: 'Vinyl', file: 'sounds/vinyl' },
];
const ALL = [SILENCE, ...MUSIC, ...SOUNDS];
export const nameOf = (id) => ALL.find((x) => x.id === id)?.name ?? 'Silence';
// The files are seamless loops at an even, quiet loudness, kept with the other hosted audio rather than in this repo
// (docs/sounds.md says how they were made and where they came from).
const V = 7; // the files' version: bump it when they change, so browsers don't keep playing the old ones
const fileFor = (id) => `${AMBIENCE_BASE}${ALL.find((x) => x.id === id).file}.mp3?v=${V}`;

const KEY = 'attested-ambience';
// Until you've chosen a sound (or Mute) yourself: the time of day's. Morning from 4 a.m. to 4 p.m., evening the rest.
// It isn't saved, so it follows the clock until you choose.
const byHour = () => { const h = new Date().getHours(); return h >= 4 && h < 16 ? 'morning' : 'evening'; };
let state = (() => {
  try {
    const saved = localStorage.getItem(KEY);
    const s = { kind: byHour(), last: 'rain', vol: 0.5, ...JSON.parse(saved || '{}') };
    if (!ALL.some((x) => x.id === s.kind)) s.kind = 'silence';
    return { ...s, missing: [] };
  } catch { return { kind: byHour(), last: 'rain', vol: 0.5, missing: [] }; }
})();
const subs = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify({ kind: state.kind, last: state.last, vol: state.vol })); } catch { /* keep it in memory */ }
  subs.forEach((f) => f());
};
export const useAmbience = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state, () => state);

// ——— Playing ———
// The files themselves are made quiet (at 0.35 of their levelled loudness, about −35 LUFS, well under the reading
// voice at about −22): a phone that won't let a page set a file's volume (iPhones) plays them as they are, and that
// has to sit under the voice. Where the slider works, its top is the file as made, and it only goes quieter.
let el = null, running = false, previewing = false, token = 0, rest = 0;
function element() {
  if (!el) { el = new Audio(); el.loop = true; el.preload = 'auto'; el.setAttribute('playsinline', ''); }
  return el;
}
const want = () => running || previewing;
const vol = () => state.vol;
// Phones may not let a page set a file's volume (iPhones ignore it): there the slider can't work for music.
// Newer iPhones keep the value a page sets but still ignore it, so they're known by name, not by testing.
const ios = typeof navigator !== 'undefined' && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
export const volumeWorks = !ios && (() => { try { if (typeof Audio === 'undefined') return true; const a = new Audio(); a.volume = 0.5; return a.volume === 0.5; } catch { return false; } })();

async function load() {
  const my = ++token;
  const a = element();
  const kind = state.kind;
  if (kind === 'silence') { a.pause(); a.removeAttribute('src'); return; }
  const item = ALL.find((x) => x.id === kind);
  const src = fileFor(kind);
  if (my !== token || !src) return;
  if (a.dataset.src !== src) {
    a.dataset.src = src; a.src = src;
    a.onerror = () => { if (item.file && !state.missing.includes(kind)) set({ missing: [...state.missing, kind] }); };
  }
  if (volumeWorks) a.volume = vol();
  if (want()) a.play().catch(() => {});
}

export const ambience = {
  choose(kind) { set({ kind }); load(); },
  volume(v) {
    set({ vol: v });
    if (el) el.volume = vol();
  },
  // The reader started or stopped: the sound follows it.
  playing(on) {
    running = on;
    if (on) load(); else if (el && !previewing) el.pause();
  },
  // A sample while choosing, even with the reader paused; it rests again once the sheet closes.
  preview(kind) { previewing = true; set(kind === 'silence' ? { kind } : { kind, last: kind }); load(); },
  // Mute: off, remembering what was on; unmute: back to it.
  mute() { previewing = true; set(state.kind === 'silence' ? { kind: state.last || 'rain' } : { kind: 'silence', last: state.kind }); load(); },
  // A moment's grace before it rests: closing the sheet by tapping the reader's play button would otherwise pause the
  // sound and start it again a beat later, a stutter (and on iPhones the restart could be refused).
  endPreview() {
    previewing = false;
    clearTimeout(rest);
    rest = setTimeout(() => { if (el && !running && !previewing) el.pause(); }, 400);
  },
};
