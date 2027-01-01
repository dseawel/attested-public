// The editor: with it on, Cmd-click (Ctrl on Windows) words in Parallels to select them, give the selection a type,
// and send it with the feedback form. Everything stays in this browser until then.
// Local and preview builds have a switch for it (EDITOR). On the site, three quick Cmd-clicks on words open it (see knock).
import { useSyncExternalStore } from 'react';

export const EDITOR = typeof import.meta.env !== 'undefined' && (import.meta.env.VITE_PREVIEW === '1' || !!import.meta.env.DEV);

// An optional hint at what looks wrong. Every report is looked at fresh either way.
// These short names are what gets sent and copied; the buttons spell two of them out (Editor.jsx).
export const MARK_TYPES = ['Should match', 'Copied', 'Reworded', 'Moved', 'Not a match'];

const KEY = 'attested-editor';
const read = () => {
  try { return { on: false, sel: [], marks: [], ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { on: false, sel: [], marks: [] }; }
};
let state = read();
const subs = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: keep it in memory */ }
  subs.forEach((f) => f());
};

export const useEditor = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state, () => state);

// The way in on the public site: three Cmd-clicks (Ctrl on Windows) on words, each within a second and a half of the
// last. True when the third one opens it. (Not Control-click on a Mac: that's the right-click menu.)
const KNOCKS = 3, GAP = 1500;
let knocks = 0, lastKnock = 0;
export function knock(now = Date.now()) {
  knocks = now - lastKnock < GAP ? knocks + 1 : 1;
  lastKnock = now;
  if (knocks < KNOCKS) return false;
  knocks = 0;
  set({ on: true, sel: [] });
  return true;
}

export const editor = {
  toggle: () => set({ on: !state.on, sel: state.on ? [] : state.sel }),
  // A word: { id (its data-k or data-ek), label ("Luke 8:33"), word ("demons") }.
  pick: (w) => set({ sel: state.sel.some((x) => x.id === w.id) ? state.sel.filter((x) => x.id !== w.id) : [...state.sel, w] }),
  drop: (id) => set({ sel: state.sel.filter((x) => x.id !== id) }),
  unpick: () => set({ sel: [] }),
  restore: (sel) => set({ sel }),
};
