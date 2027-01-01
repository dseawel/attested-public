import { useEffect, useRef, useState } from 'react';
import { PHONE } from '../lib/phone.js';
import { closeOnTapOutside } from '../lib/tapOutside.js';
import { MUSIC, SOUNDS, ambience, nameOf, useAmbience, volumeWorks } from '../lib/ambience.js';

// The six computer voices of Other writings, each by accent and how it sounds. Nothing marked as a default or as
// "good for" anything: the choice is the listener's.
export const VOICES = [
  { id: 'anna', kokoro: 'af_heart', name: 'Anna', accent: 'American', sound: 'warm and clear' },
  { id: 'lydia', kokoro: 'af_bella', name: 'Lydia', accent: 'American', sound: 'bright and gentle' },
  { id: 'michael', kokoro: 'am_michael', name: 'Michael', accent: 'American', sound: 'calm and steady' },
  { id: 'phoebe', kokoro: 'bf_emma', name: 'Phoebe', accent: 'British', sound: 'soft and measured' },
  { id: 'george', kokoro: 'bm_george', name: 'George', accent: 'British', sound: 'deep and unhurried' },
  { id: 'lewis', kokoro: 'bm_lewis', name: 'Lewis', accent: 'British', sound: 'light and clear' },
];
export const voiceFor = (kokoro) => VOICES.find((v) => v.kokoro === kokoro)?.id ?? null;

const Check = () => <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Mic = () => <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
const Note = () => <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="6.5" cy="18" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="16.5" cy="16" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>;
// The same notes, struck through: the background sound is muted.
const NoteOff = () => <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M9 18V6l10-2v12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="6.5" cy="18" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><circle cx="16.5" cy="16" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M3.5 3.5l17 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>;
const Caret = () => <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M7 14l5-5 5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;

// A pill in the audio reader that opens a sheet above it. One sheet open at a time; a click outside or Escape closes it.
function Pill({ icon, label, title, open, setOpen, wide, first, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const off = closeOnTapOutside((t) => ref.current?.contains(t), () => setOpen(false), (t) => !!t.closest?.('.ap-pill, .nar-rate')); // closing only, unless it's another pill: then that one opens
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('keydown', esc);
    return () => { off(); removeEventListener('keydown', esc); };
  }, [open, setOpen]);
  return (
    <div className="ap-wrap" ref={ref}>
      <button type="button" className={`ap-pill${open ? ' on' : ''}`} aria-expanded={open} aria-haspopup="dialog" title={title} onClick={() => { if (!open && first?.()) return; setOpen(!open); }}>
        {icon}<span className="ap-label">{label}</span><Caret />
      </button>
      {open && <div className={`ap-sheet${wide ? ' wide' : ''}`} role="dialog" aria-label={title}>{children}</div>}
    </div>
  );
}

function Row({ on, name, note, cols, sub, onPick }) {
  return (
    <button type="button" aria-pressed={on} className={`ap-row${on ? ' on' : ''}${note || cols ? '' : ' bare'}${cols ? ' tab' : ''}`} onClick={onPick}>
      <span className="ap-check">{on && <Check />}</span>
      <span className="ap-name">{name}{sub && <small className="ap-sub">{sub}</small>}</span>
      {/* Voices: accent and sound in columns of their own, so each lines up down the list. */}
      {cols ? cols.map((c, i) => <span key={i} className={`ap-note ap-c${i}`}>{c}</span>) : note && <span className="ap-note">{note}</span>}
    </button>
  );
}

const Info = () => <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="M12 11v6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /><circle cx="12" cy="7.6" r="1.15" fill="currentColor" /></svg>;
// What the computer voices are: what made them, and that they can stumble on names.
const KOKORO = <>computer voices, made with Kokoro, an open-source speech model (Apache 2.0). They can mispronounce names and rare words, and read every passage at the same even pace.</>;

const Quiet = () => <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10zM16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const Loud = () => <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

// voice: { id, set(id), missing: Set of ids not recorded for this book yet } — Other writings only. The Bible keeps
// Bob Souer's narration and shows only the sound pill.
export default function AudioPills({ voice }) {
  const { kind, vol, missing, last } = useAmbience();
  // Muted is its own switch: the chosen sound stays chosen (and named), with a line through its note.
  const muted = kind === 'silence';
  const chosen = muted ? last || 'rain' : kind;
  const [open, setOpen] = useState(null);
  const which = (k) => (v) => { setOpen(v ? k : null); if (!v && k === 'sound') ambience.endPreview(); };
  // voice.human: a human narrator listed first (Bob Souer, in the Bible), the computer voices after him.
  const all = voice ? [...(voice.human ? [voice.human] : []), ...VOICES] : [];
  const v = voice && all.find((x) => x.id === voice.id);
  const [about, setAbout] = useState(false); // the note on the voices, open
  const infoRef = useRef(null);
  const bubbleRef = useRef(null);
  useEffect(() => (about ? closeOnTapOutside((t) => infoRef.current?.contains(t) || bubbleRef.current?.contains(t), () => setAbout(false)) : undefined), [about]);
  useEffect(() => { if (open !== 'voice') setAbout(false); }, [open]);
  return (
    <div className="ap">
      {voice && (
        <Pill icon={<Mic />} label={v?.name ?? 'Voice'} title="Voice" open={open === 'voice'} setOpen={which('voice')}>
          {/* One info icon, by the heading, for the whole list: who reads, and what the computer voices are. */}
          {/* The info button at the heading's right; its note is a bubble over the list (nothing moves), and a tap
              anywhere else closes it without also picking a voice. */}
          <div className="ap-head ap-head-info">Voice
            <button type="button" className="ap-info" ref={infoRef} aria-expanded={about} aria-label="About these voices" title="About these voices"
              onClick={() => setAbout((a) => !a)}><Info /></button>
            {about && <div className="ap-bubble" ref={bubbleRef} role="note">{voice.human?.info && <p>{voice.human.info}</p>}<p>{voice.human ? 'The others are' : 'These are'} {KOKORO}</p></div>}
          </div>
          {all.map((x) => (
            <Row key={x.id} on={x.id === voice.id} name={x.name} cols={voice.missing?.has(x.id) ? ['Not recorded yet'] : [x.accent, x.sound]}
              onPick={() => { voice.set(x.id); setOpen(null); }} />
          ))}
        </Pill>
      )}
      <Pill icon={muted ? <NoteOff /> : <Note />} label={nameOf(chosen)} title={muted ? `Background sound: ${nameOf(chosen)}, muted` : 'Background sound'} open={open === 'sound'} setOpen={which('sound')} wide
        first={() => { // phones: while muted, the first tap unmutes; the next opens the menu
          if (!muted || !matchMedia(PHONE).matches) return false;
          ambience.mute(); ambience.endPreview(); return true;
        }}>
        {/* On top, away from the reader's own seek bar: the volume while something plays (where the browser lets a
            page set it), and a plain Mute button at the right. */}
        <div className="ap-vol">
          {kind !== 'silence' && volumeWorks
              ? <input type="range" min="0" max="1" step="0.01" value={vol} onChange={(e) => ambience.volume(Number(e.target.value))}
                  style={{ '--p': `${vol * 100}%` }} aria-label="Background volume" />
              : <span className="ap-vol-gap" />}
          <button type="button" className={`ap-mute${kind === 'silence' ? ' on' : ''}`} aria-pressed={kind === 'silence'} onClick={() => ambience.mute()}>
            {kind === 'silence' ? <Quiet /> : <Loud />}{kind === 'silence' ? 'Muted' : 'Mute'}
          </button>
        </div>
        <div className="ap-cols">
          <div>
            <div className="ap-head">Music</div>
            {MUSIC.map((x) => <Row key={x.id} on={x.id === chosen} name={x.name} sub={missing.includes(x.id) ? 'Not added yet' : x.id === chosen && muted ? 'Muted' : null} onPick={() => ambience.preview(x.id)} />)}
          </div>
          <div>
            <div className="ap-head">Sounds</div>
            {SOUNDS.map((x) => <Row key={x.id} on={x.id === chosen} name={x.name} sub={missing.includes(x.id) ? 'Not added yet' : x.id === chosen && muted ? 'Muted' : null} onPick={() => ambience.preview(x.id)} />)}
          </div>
        </div>
      </Pill>
    </div>
  );
}

// Speed: its button opens a sheet above it with a stepped slider, half speed to double, the usual steps for listening.
export const SPEEDS = [0.75, 1, 1.25, 1.5]; // past 1.5 it is hard to follow; under 0.75 it drags
export function RatePill({ rate, setRate }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const off = closeOnTapOutside((t) => ref.current?.contains(t), () => setOpen(false), (t) => !!t.closest?.('.ap-pill, .nar-rate')); // closing only, unless it's another pill: then that one opens
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('keydown', esc);
    return () => { off(); removeEventListener('keydown', esc); };
  }, [open]);
  const i = Math.max(0, SPEEDS.indexOf(rate));
  return (
    <div className="ap-wrap nar-rate-wrap" ref={ref}>
      <button type="button" className={`nar-btn nar-rate${open ? ' on' : ''}`} aria-expanded={open} aria-haspopup="dialog" aria-label={`Speed ${rate}×`} title="Speed" onClick={() => setOpen(!open)}>{rate}×</button>
      {open && (
        <div className="ap-sheet ap-speed" role="dialog" aria-label="Speed">
          <div className="ap-speed-head"><span className="ap-head">Speed</span><b>{rate}×</b></div>
          <input type="range" min="0" max={SPEEDS.length - 1} step="1" value={i} onChange={(e) => setRate(SPEEDS[Number(e.target.value)])}
            aria-label="Speed" aria-valuetext={`${rate} times`} style={{ '--p': `${(i / (SPEEDS.length - 1)) * 100}%` }} />
          <div className="ap-ticks" aria-hidden="true">
            {SPEEDS.map((x, k) => <button key={x} type="button" tabIndex={-1} className={k === i ? 'on' : undefined} onClick={() => setRate(x)}>{x === 1 ? '1×' : x}</button>)}
          </div>
        </div>
      )}
    </div>
  );
}

// Where the player would be, when the audio carried over to a book that isn't recorded yet: says so, then goes.
export function NoAudio({ label, onClose }) {
  useEffect(() => { const t = setTimeout(onClose, 6000); return () => clearTimeout(t); }, [label]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="nar-none" role="status">
      <span>No audio for {label} yet.</span>
      <button type="button" className="nar-btn nar-close" onClick={onClose} aria-label="Dismiss"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg></button>
    </div>
  );
}
