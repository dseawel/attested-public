// "English under each word": shown in place of the BSB link while reading the Greek. A small switch, after its words.
export default function IlinToggle({ checked, onChange, className = '', label = 'English under words' }) {
  return (
    <label className={`ilin-tog ${className}`}>
      <span>{label}</span>
      <input type="checkbox" role="switch" checked={!!checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
