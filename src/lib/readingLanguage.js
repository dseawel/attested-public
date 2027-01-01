// The reading language, offered from inside the phone's Text sheet: the reader on screen says what it has (its
// languages, and "English under words" where there is one), and the sheet shows it above size, font and spacing.
import { useEffect, useSyncExternalStore } from 'react';

let current = null;
const subs = new Set();
const tell = () => subs.forEach((f) => f());

// cfg: { options: [{ id, label, lang, sub, className }] (sub: a small English line under the label), value, set(id), under: { checked, set(bool) } | null } or null.
export function useLanguageControl(cfg) {
  const key = cfg ? JSON.stringify([cfg.options.map((o) => o.id + o.label + (o.sub ?? '')), cfg.value, cfg.under?.checked ?? null]) : '';
  useEffect(() => {
    current = cfg; tell();
    return () => { if (current === cfg) { current = null; tell(); } };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}
export const useLanguage = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => current, () => null);

// Reading in an original language, then moving to a book in another one (Greek to Hebrew or Coptic), goes back
// to English; few readers know them all. Within one language (Mark to Acts) the choice stays. Remembers the last
// language read (this visit only); the first book opened never resets.
let lastOrig = null;
export function useOriginalReset(code, active, reset) {
  useEffect(() => {
    if (!code) return;
    const prev = lastOrig;
    lastOrig = code;
    if (prev && prev !== code && active) reset();
  }, [code]); // eslint-disable-line react-hooks/exhaustive-deps
}
