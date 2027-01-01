import { useCallback, useState } from 'react';

// Reading preferences, remembered in this browser (if storage is available).
const KEY = 'attested-prefs';
const DEFAULTS = {
  lang: 'en', // 'en' = read the BSB, 'gr' = read the Greek
  pron: 'modern', // how Greek words are spelled out to say: 'modern' (default) or 'erasmian'
  interlinear: false, // in Greek mode, show the BSB English under each word
  copunder: false, // in the Coptic (Gospel of Thomas), a short English under each word
  pwriter: 'lk', // Parallels: the Gospel you are writing (the last in the default order)
  porder: 'mk-mt-lk', // Parallels: the order the Gospels were written (Markan priority by default)
  pset: 'gospels', // Parallels: which set opens with no passage given, 'gospels' or 'kings' (Kings & Chronicles)
  kwriter: 'ch', // Kings & Chronicles: the book you are writing
  pindep: false, // Parallels' whole-book scrolls: scroll each book on its own (off: the others keep pace, passage by passage)
  korder: 'sk-ch', // Kings & Chronicles: which came first (the Chronicler used Samuel–Kings, by default)
  layers: false, // in the reader, dotted bands where scholars argue a passage is a later layer (off by default)
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    // Every preference used to be saved at once, so a stored pronunciation may be the old default rather than a
    // choice. Keep it only if it was picked (pronChosen); otherwise use today's default.
    if (!saved.pronChosen) delete saved.pron;
    return { ...DEFAULTS, ...saved };
  } catch { return DEFAULTS; }
}

export function usePrefs() {
  const [prefs, setPrefs] = useState(load);
  const set = useCallback((patch) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
      return next;
    });
  }, []);
  return [prefs, set];
}
