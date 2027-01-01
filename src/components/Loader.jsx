// Attested's loading mark: the three Gospel bars of the Parallels icon, hopping one after another, then resting.
// Centred in the space that's loading; it fades in after a moment, so a quick load never flashes it.
export default function Loader({ label = 'Loading', className = '' }) {
  return (
    <div className={`loader ${className}`} role="status" aria-label={label}>
      <span className="loader-bars" aria-hidden="true"><i /><i /><i /></span>
    </div>
  );
}
