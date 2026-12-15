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

export default function DetailReading({ label, value, unit, status, kind, graphic, children }) {
  const Icon = DETAIL_ICONS[kind];
  return (
    <section className="detail-card detail-reading" data-metric={kind}>
      {(Icon || graphic) && (
        <div className="detail-reading-icon" aria-hidden="true">
          {graphic ?? <Icon strokeWidth={1.7} />}
        </div>
      )}
      <div className="detail-reading-content">
        <h3>{label}</h3>
        <p className="detail-reading-value">{value}{unit && <span>{unit}</span>}</p>
        {status && <p className="detail-reading-status">{status}</p>}
        {children}
      </div>
    </section>
  );
}
