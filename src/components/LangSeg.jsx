import { useEffect, useState } from 'react';

// The reading-language switch (English | Ἑλληνικά or עברית). Switching re-lays out the whole text, which can take a
// moment, so the choice lights straight away and shows the loading bars, the browser paints that, and only then does
// the slow part start. The bars hop on the compositor, so they keep moving while the page is busy. Once the new text
// has painted, the label comes back.
export default function LangSeg({ value, onChange, orig }) {
  const [pending, setPending] = useState(null);
  const shown = pending ?? value;
  useEffect(() => {
    if (!pending || pending !== value) return undefined;
    const r = requestAnimationFrame(() => setPending(null)); // the frame after the new text: it's on screen
    return () => cancelAnimationFrame(r);
  }, [pending, value]);
  const pick = (id) => {
    if (id === shown) return;
    setPending(id);
    requestAnimationFrame(() => setTimeout(() => onChange(id), 0)); // after the lit button has been painted
  };
  const btn = (id, label, lang) => (
    <button type="button" aria-pressed={shown === id} aria-busy={pending === id || undefined} onClick={() => pick(id)} lang={lang}>
      <span className="seg-lab">{label}</span>
      {pending === id && <span className="seg-busy" aria-hidden="true"><i /><i /><i /></span>}
    </button>
  );
  return (
    <div className="seg" role="group" aria-label="Reading language">
      {btn('en', 'English')}
      {btn('gr', orig.label, orig.lang)}
    </div>
  );
}
