import { fixPairs } from '../data/pairFixes.js';
import { useEffect, useState } from 'react';

// Data files live in public/data and are fetched on demand.
// A small module-level cache means revisiting a chapter is instant.
const cache = new Map();

// A preview build (VITE_PREVIEW=1, never the real site) is for hosts that cap the number of files, so there the
// chapters come five to a file: data/bundle/mark-0.json holds Mark 1–5, keyed by chapter number.
const PREVIEW = import.meta.env?.VITE_PREVIEW === '1';
const CHAPTER = /^([a-z0-9-]+)-(\d+)\.json$/;

export function load(path) {
  const m = PREVIEW && path.match(CHAPTER);
  if (m) {
    const c = Number(m[2]);
    return load(`bundle/${m[1]}-${Math.floor((c - 1) / 5)}.json`).then((b) => {
      if (!b[c]) throw new Error(`Couldn't load ${path}`);
      return b[c];
    });
  }
  if (!cache.has(path)) {
    const p = fetch(`./data/${path}`).then((r) => {
      if (!r.ok) throw new Error(`Couldn't load ${path}`);
      return r.json().then((d) => (/parallels\/g-\d+\.json$/.test(path) ? fixPairs(d) : d)); // hand corrections (src/data/pairFixes.js)
    });
    p.catch(() => cache.delete(path)); // allow a retry after a failure
    cache.set(path, p);
  }
  return cache.get(path);
}

export function useJson(path) {
  // `path` records which file `data` came from: while the next file loads, the previous one's
  // data is kept (so pages don't flash empty), and callers that must not mix them can check it.
  const [state, setState] = useState({ data: null, error: null, loading: !!path, path: null });
  useEffect(() => {
    if (!path) { setState({ data: null, error: null, loading: false, path: null }); return; }
    let live = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    load(path).then(
      (data) => live && setState({ data, error: null, loading: false, path }),
      (error) => live && setState({ data: null, error, loading: false, path }),
    );
    return () => { live = false; };
  }, [path]);
  return state;
}

// The list of manuscripts and editions (shared by every chapter).
export const useCatalog = () => useJson('witnesses.json');

// One chapter's verses, words and collation.
export const useChapter = (bookSlug, chapter) =>
  useJson(bookSlug ? `${bookSlug}-${String(chapter).padStart(2, '0')}.json` : null);

// Warm the cache for neighboring chapters so Next/Previous feel instant.
export const prefetchChapter = (bookSlug, chapter) =>
  load(`${bookSlug}-${String(chapter).padStart(2, '0')}.json`).catch(() => {});

// Parallels: the passage list, and one passage at a time.
// Parallels' passage list: the Gospels' (parallels/) or Kings & Chronicles' (parallels-ot/).
export const useParallelIndex = (on = true, dir = 'parallels') => useJson(on ? `${dir}/index.json` : null);
// Passages come 20 to a file (see pipeline/parallels.py); pick ours out of its group.
export function usePassage(meta, dir = 'parallels') {
  const group = useJson(meta ? `${dir}/g-${String(meta.g).padStart(2, '0')}.json` : null);
  return { ...group, data: group.data?.[meta?.f] ?? null };
}

// Several files at once (Side by side): { data: [..] | null, error }.
export function useJsonMany(paths) {
  const key = paths.join('|');
  const [state, setState] = useState({ data: null, error: null, key: null });
  useEffect(() => {
    let live = true;
    Promise.all(paths.map(load)).then(
      (data) => live && setState({ data, error: null, key }),
      (error) => live && setState({ data: null, error, key }),
    );
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.key === key ? state : { data: null, error: null, key };
}
