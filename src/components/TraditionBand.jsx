import { traditionById } from '../data/traditions.js';

// OT: a band where verses one tradition lacks begin (the Later layers band's look), or a thin line where
// they end. Selecting it opens the note in the evidence panel.
export default function TraditionBand({ band, end, on, onSelect }) {
  const where = band.from === band.to ? `verse ${band.from}` : `verses ${band.from}–${band.to}`;
  if (end) return <p className="ly-end" lang="en"><span>End of {where}</span></p>;
  const t = traditionById(band.id);
  return (
    <button type="button" className={`ly-band tr-band${on ? ' on' : ''}`} lang="en" onClick={onSelect} aria-pressed={on}>
      <span className="ly-what"><b>Not in the Septuagint</b> · {where}</span>
      <span className="ly-tier">{t?.title ?? 'Why'} <span aria-hidden="true">›</span></span>
    </button>
  );
}
