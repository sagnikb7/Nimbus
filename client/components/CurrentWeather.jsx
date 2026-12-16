import { useState, useEffect } from 'react';
import { ArrowDown, ArrowUp, RefreshCw } from 'lucide-react';
import { getWeatherIcon } from '../utils/weatherIcon';

const MAX_REGION_LABEL_LENGTH = 28;

// Live clock in the city's own timezone, so users can relate the sunrise/sunset
// bar to "now" regardless of their own location. Ticks every 30s.
function useCityClock(tzId, fallbackLocaltime) {
  const format = () => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: tzId,
        hour: 'numeric',
        minute: '2-digit',
      }).format(new Date());
    } catch {
      const t = fallbackLocaltime?.split(' ')[1];
      if (!t) return '';
      let [h, m] = t.split(':').map(Number);
      const ap = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      return `${h}:${String(m).padStart(2, '0')} ${ap}`;
    }
  };
  const [time, setTime] = useState(format);
  useEffect(() => {
    setTime(format());
    const id = setInterval(() => setTime(format()), 30_000);
    return () => clearInterval(id);
  }, [tzId, fallbackLocaltime]);
  return time;
}

export default function CurrentWeather({ data, savedCity, tempUnit, displayTemperature, freshness, locationAction, refreshing, onRefresh, children }) {
  const { location, current } = data;

  const date = new Date(location.localtime);
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
  const monthDay = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const formatted = `${weekday} · ${monthDay}`;
  const place = savedCity ?? location;
  const regionName = [place.region, place.country].filter(Boolean).join(', ');
  const countryLabel = place.country === 'United Kingdom of Great Britain and Northern Ireland'
    ? 'United Kingdom'
    : place.country;
  const regionLabel = regionName.length > MAX_REGION_LABEL_LENGTH && countryLabel
    ? countryLabel
    : regionName;

  const iconUrl = getWeatherIcon(current.condition.id, current.is_day, { animated: true });

  // High / low from today's forecast (data already includes 3-day forecast)
  const today = data.daily?.[0];
  const hi = today ? Math.round(today.high[tempUnit]) : null;
  const lo = today ? Math.round(today.low[tempUnit]) : null;

  const localTime = useCityClock(location.timezone, location.localtime);

  const actualTemperature = Math.round(current.temp[tempUnit]);
  const temperature = String(displayTemperature ?? actualTemperature);
  const feelsLike = Math.round(current.feels_like[tempUnit]);

  return (
    <div className="current-weather">
      <div className="current-location">
        <div className="current-location-heading">
          <h2 className="current-city">{place.name}</h2>
          <div className="current-location-actions">
            <button
              type="button"
              className="current-refresh"
              onClick={() => onRefresh()}
              disabled={refreshing}
              aria-label="Refresh weather"
              aria-busy={refreshing}
            >
              <RefreshCw aria-hidden="true" />
            </button>
            {locationAction}
          </div>
        </div>
        <div className="current-location-details">
          <p className="current-region" title={regionName}>
            {regionLabel}
          </p>
          <p className="current-meta">
            <span className="current-date">{formatted}</span>
            {localTime && (
              <span className="current-clock" title="Local time">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <polyline points="12 7 12 12 15.5 14" />
                </svg>
                <span>{localTime}<span className="current-clock-local"> local</span></span>
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="current-main">
        <div className="current-reading" role="img" aria-label={`${actualTemperature} degrees ${tempUnit === 'c' ? 'Celsius' : 'Fahrenheit'}`}>
          <div
            className="current-temp"
            aria-hidden="true"
            data-wide={temperature.length > 2 || undefined}
            data-leading-digit={temperature[0]}
          >
            <span className="current-temp-value">{temperature}</span>
            <span className="current-temp-deg">&deg;</span>
          </div>
        </div>

        <div className="current-context">
          <dl className="current-stats" aria-label="Temperature comparisons">
            {hi !== null && (
              <div className="current-stat-high">
                <dt aria-label="High"><ArrowUp aria-hidden="true" /></dt>
                <dd>{hi}&deg;</dd>
              </div>
            )}
            {lo !== null && (
              <div className="current-stat-low">
                <dt aria-label="Low"><ArrowDown aria-hidden="true" /></dt>
                <dd>{lo}&deg;</dd>
              </div>
            )}
            <div className="current-stat-feels">
              <dt>Feels like</dt>
              <dd>{feelsLike}&deg;</dd>
            </div>
          </dl>
        </div>

        <p className="current-condition">
          <picture className="current-condition-icon">
            <source media="(prefers-reduced-motion: reduce)" srcSet={getWeatherIcon(current.condition.id, current.is_day)} />
            <img src={iconUrl} alt="" width="32" height="32" />
          </picture>
          <span>{current.condition.text}</span>
        </p>
      </div>

      {freshness && <div className="current-freshness">{freshness}</div>}

      {children}
    </div>
  );
}
