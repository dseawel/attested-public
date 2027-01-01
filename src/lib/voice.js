// The listener's voice, and carrying the audio from one book to the next.
//
// The voice you pick by hand is your preferred voice, everywhere (the Bible and the Apocryphal books). Where a book
// isn't recorded in it, the reader takes the nearest voice that is, by how it sounds first, then gender and
// accent, without forgetting your choice: the next book that has your voice uses it again.

const KEY = 'attested-voice-pref';
export const preferredVoice = () => {
  try { return localStorage.getItem(KEY) || localStorage.getItem('attested-bible-voice') || localStorage.getItem('attested-voice') || null; } catch { return null; }
};
export const setPreferredVoice = (id) => { try { localStorage.setItem(KEY, id); } catch { /* keep it for this visit */ } };

// Each voice's nearest neighbours, closest first: Bob Souer (an American man, a warm storyteller) and the six
// computer voices (see VOICES in components/AudioPills.jsx).
const NEAR = {
  souer: ['michael', 'george', 'anna', 'lewis', 'lydia', 'phoebe'],
  anna: ['lydia', 'phoebe', 'michael', 'souer', 'george', 'lewis'],
  lydia: ['anna', 'phoebe', 'lewis', 'michael', 'souer', 'george'],
  michael: ['souer', 'george', 'lewis', 'anna', 'lydia', 'phoebe'],
  phoebe: ['anna', 'lydia', 'george', 'lewis', 'michael', 'souer'],
  george: ['michael', 'souer', 'lewis', 'phoebe', 'anna', 'lydia'],
  lewis: ['michael', 'lydia', 'george', 'souer', 'anna', 'phoebe'],
};
// The voices to try for a book, in order: your preferred voice (or the reader's default), then its neighbours.
export const voiceOrder = (fallback, pref = preferredVoice()) => {
  const want = pref ?? fallback;
  return [want, ...(NEAR[want] ?? [])];
};

// Carrying the audio across: when a player goes away while it's playing (you opened another book or chapter, not
// pressed ×), the next reader to load starts its own player from the top, in the same (or nearest) voice.
const bus = { playing: false, carry: 0 };
export const audioBus = {
  playing(on) { bus.playing = on; },
  stopped() { bus.playing = false; }, // closed by hand: nothing to carry
  leaving() { if (bus.playing) bus.carry = Date.now(); bus.playing = false; },
  // Taken once, and only soon after the old player went: a later visit doesn't start playing on its own.
  take() { const on = bus.carry && Date.now() - bus.carry < 8000; bus.carry = 0; return !!on; },
};

// Which book is playing right now ("b:mark" or "l:tobit"), for the wave beside it in the books menu.
let now = null;
const nowSubs = new Set();
export const setNowPlaying = (key) => { if (key !== now) { now = key; nowSubs.forEach((f) => f()); } };
export const subscribeNowPlaying = (f) => { nowSubs.add(f); return () => nowSubs.delete(f); };
export const getNowPlaying = () => now;

// Phones: the player shrunk into the toolbar ("mini"), and what the toolbar's pill shows then ("Mark 1 · 2:14").
let mini = false;
let clockLine = '';
const miniSubs = new Set();
const tellMini = () => miniSubs.forEach((f) => f());
export const setPlayerMini = (on) => { if (on !== mini) { mini = on; tellMini(); } };
export const setPlayerClock = (s) => { if (s !== clockLine) { clockLine = s; tellMini(); } };
export const subscribeMini = (f) => { miniSubs.add(f); return () => miniSubs.delete(f); };
export const getMini = () => mini;
export const getPlayerClock = () => clockLine;

// The players scroll the page to follow the reading. Those scrolls aren't the reader's, so the phone's toolbar
// ignores them (it shows and hides only for scrolling you do yourself). A touch, wheel or key ends the window early.
let autoUntil = 0;
export const markAutoScroll = () => { autoUntil = Date.now() + 1200; };
export const autoScrolling = () => Date.now() < autoUntil;
export const endAutoScroll = () => { autoUntil = 0; };
