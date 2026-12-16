import { AirVent, Cloud, CloudRain, Droplet, Droplets, Eye, Gauge, Sun, Wind } from 'lucide-react';

const DETAIL_ICONS = {
  precip: CloudRain,
  aqi: AirVent,
  wind: Wind,
  dewpoint: Droplet,
  uv: Sun,
  cloud_cover: Cloud,
  pressure_mb: Gauge,
  visibility_km: Eye,
  humidity: Droplets,
};

export default function DetailReading({ heading, headingId, label, value, unit, status, kind, graphic, children }) {
  const Icon = DETAIL_ICONS[kind];
  return (
    <section className="detail-card detail-reading" data-metric={kind}>
      <header className="detail-reading-heading">
        {(Icon || graphic) && (
          <div className="detail-reading-icon" aria-hidden="true">
            {graphic ?? <Icon strokeWidth={1.7} />}
          </div>
        )}
        <h2 id={headingId} aria-live="polite">{heading}</h2>
      </header>
      <div className="detail-reading-content">
        <p className="detail-reading-label">{label}</p>
        <p className="detail-reading-value">{value}{unit && <span>{unit}</span>}</p>
        {status && <p className="detail-reading-status">{status}</p>}
        {children}
      </div>
    </section>
  );
}
