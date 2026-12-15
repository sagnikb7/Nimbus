// Reuse the same schematic glyph on the dashboard and in the calendar.
export default function MoonPhaseIcon({ illumination, waxing, className }) {
  const center = 12;
  const radius = 10;
  const fraction = Math.max(0, Math.min(1, illumination / 100));
  const outer = waxing ? 1 : 0;
  const inner = fraction > 0.5 ? outer : 1 - outer;
  const terminator = Math.abs(radius * (1 - 2 * fraction));
  const edge = `M 12 2 A 10 10 0 0 ${outer} 12 22 A ${terminator} 10 0 0 ${inner} 12 2 Z`;

  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx={center} cy={center} r={radius} fill="currentColor" opacity="0.15" />
      {fraction >= 0.999 && <circle cx={center} cy={center} r={radius} fill="currentColor" />}
      {fraction > 0.001 && fraction < 0.999 && <path d={edge} fill="currentColor" />}
      <circle cx={center} cy={center} r={radius} fill="none" stroke="currentColor" strokeWidth="0.65" opacity="0.45" />
    </svg>
  );
}
