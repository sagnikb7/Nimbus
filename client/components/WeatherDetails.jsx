import { formatDewPoint } from '../utils/comfortUtils';
import { ATMOSPHERE_METRICS, formatMetricNumber } from '../utils/atmosphereMetrics';

import MoonPhaseIcon from './MoonPhaseIcon';
import { getAQITileAlert, getWeatherTileAlerts } from '../utils/weatherTileAlerts';

export default function WeatherDetails({ current, pages, aqi, tempUnit, moon, forecastDays, localtime, onOpenDetail }) {
  const alerts = getWeatherTileAlerts(current, forecastDays, localtime);
  const tiles = {
    precip: { label: 'Precip', value: `${current.precip_mm} mm` },
    aqi: {
      label: 'AQI',
      value: aqi.numeric ?? aqi.level?.label,
      alert: getAQITileAlert(aqi.level, aqi.numeric, aqi.epa),
    },
    wind: { label: 'Wind', value: `${current.wind.speed_kph} km/h` },
    moon: {
      label: `Moon · ${moon.phase}`,
      value: (
        <span className="detail-pill-moon">
          <MoonPhaseIcon {...moon} className="detail-pill-icon" />
          {Math.round(moon.illumination)}%
        </span>
      ),
    },
    dewpoint: { label: 'Dew point', value: formatDewPoint(current.dewpoint?.[tempUnit], tempUnit) },
  };

  return (
    <div className="weather-metrics">
      {pages.map(({ id, title }, i) => {
        const unit = ATMOSPHERE_METRICS[id]?.unit;
        const suffix = unit === '%' ? '%' : unit ? ` ${unit}` : '';
        const tile = tiles[id] ?? { label: title, value: `${formatMetricNumber(current[id])}${suffix}` };
        const alert = tile.alert ?? alerts[id];
        const cls = [
          'detail-pill detail-pill--interactive',
          alert ? 'detail-pill--alert' : '',
          alert?.severe ? 'detail-pill--alert-severe' : '',
        ].filter(Boolean).join(' ');
        return (
          <button
            className={cls}
            key={id}
            style={{ animationDelay: `${i * 60}ms`, ...(alert ? { '--alert-color': alert.color } : null) }}
            onClick={(event) => onOpenDetail(id, event)}
            type="button"
          >
            <span className="detail-pill-value">{tile.value}</span>
            <span className="detail-pill-label">{tile.label}</span>
            {alert && alert.label !== tile.value && <span className="detail-pill-alert-note">{alert.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
