// Anonymous counts: one word ("read", "word", "parallels" or "feedback") sent to worker/index.js, which adds one
// to that day's total. Nothing about the reader is sent or kept.
import { HOSTS, FEEDBACK_FORM, SUGGEST_URL } from '../config.js';
import { toast } from './share.js';

// To leave a device out: opening the site once with ?count=off leaves that browser out (?count=on brings it back). The
// choice is kept in that browser only, so each site, and a Home Screen copy, needs it once.
const KEY = 'attested-count';
const live = HOSTS.some((h) => location.hostname === h || location.hostname === `www.${h}`);
let off = false;
try {
  const q = new URLSearchParams(location.search);
  const ask = q.get('count');
  if (ask === 'off') localStorage.setItem(KEY, 'off');
  if (ask === 'on') localStorage.removeItem(KEY);
  off = localStorage.getItem(KEY) === 'off';
  if (ask === 'off' || ask === 'on') setTimeout(() => toast(off ? 'This device isn’t counted' : 'This device is counted'), 1500);
} catch { /* storage blocked */ }

export function count(event) {
  if (!live || off || navigator.webdriver) return;
  try { navigator.sendBeacon('/api/count', event); } catch { /* never get in the reader's way */ }
}

// Read and Parallels count once each time the site is opened, however often you switch between them.
const seen = new Set();
export function countOnce(event) {
  if (seen.has(event)) return;
  seen.add(event);
  count(event);
}

// Every link to the feedback form, wherever it is.
addEventListener('click', (e) => {
  const href = e.target.closest?.('a[href]')?.href;
  if (href && (href === SUGGEST_URL || href.startsWith(FEEDBACK_FORM))) count('feedback');
}, true);
