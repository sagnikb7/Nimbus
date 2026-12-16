import { formatDewPoint } from '../utils/comfortUtils';
import { ATMOSPHERE_METRICS, formatMetricNumber } from '../utils/atmosphereMetrics';

import MoonPhaseIcon from './MoonPhaseIcon';
import { getAQITileAlert, getWeatherTileAlerts } from '../utils/weatherTileAlerts';

export default function WeatherDetails({ current, pages, aqi, tempUnit, moon, forecastDays, localtime, onOpenDetail }) {
  const alerts = getWeatherTileAlerts(current, forecastDays, localtime);
  const tiles = {
    precip: { label: 'Precip', value: `${current.precip_mm} mm` },
    aqi: {
      label: aqi.numeric != null ? 'AQI' : 'EPA category',
      value: aqi.numeric ?? aqi.epa,
      alert: getAQITileAlert(aqi.level, aqi.numeric, aqi.epa),
    },
    wind: { label: 'Wind', value: `${current.wind.speed_kph} km/h` },
    moon: {
      label: 'Moon',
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
      {pages.map(({ id, title }) => {
        const unit = ATMOSPHERE_METRICS[id]?.unit;
        const suffix = unit === '%' ? '%' : unit ? ` ${unit}` : '';
        const tile = tiles[id] ?? { label: title, value: `${formatMetricNumber(current[id])}${suffix}` };
        const alert = tile.alert ?? alerts[id];
        const valueText = id === 'moon' ? `${Math.round(moon.illumination)}%` : tile.value;
        const status = id === 'aqi' ? aqi.level?.label : alert?.label;
        const compact = typeof valueText === 'string' && valueText.length > 9;
        const cls = [
          'detail-pill detail-pill--interactive',
          alert ? 'detail-pill--alert' : '',
          alert?.severe ? 'detail-pill--alert-severe' : '',
        ].filter(Boolean).join(' ');
        return (
          <button
            className={cls}
            aria-label={[valueText, tile.label, status].filter(value => value != null).join(', ')}
            key={id}
            style={alert ? { '--alert-color': alert.color } : undefined}
            onClick={(event) => onOpenDetail(id, event)}
            type="button"
          >
            <span className="detail-pill-value" data-compact={compact || undefined}>{tile.value}</span>
            <span className="detail-pill-label">{tile.label}</span>
          </button>
        );
      })}
    </div>
  );
}
