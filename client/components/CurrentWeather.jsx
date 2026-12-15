import { useState, useEffect } from 'react';
import { ArrowDown, ArrowUp, Thermometer } from 'lucide-react';
import { getWeatherIcon } from '../utils/weatherIcon';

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

export default function CurrentWeather({ data, tempUnit, freshness, locationAction, children }) {
  const { location, current } = data;

  const date = new Date(location.localtime);
  const weekday = date.toLocaleDateString('en-US', { weekday: 'short' });
  const monthDay = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  const formatted = `${weekday} · ${monthDay}`;

  const iconUrl = getWeatherIcon(current.condition.id, current.is_day, { animated: true });

  // High / low from today's forecast (data already includes 3-day forecast)
  const today = data.daily?.[0];
  const hi = today ? Math.round(today.high[tempUnit]) : null;
  const lo = today ? Math.round(today.low[tempUnit]) : null;

  const localTime = useCityClock(location.timezone, location.localtime);

  const temperature = String(Math.round(current.temp[tempUnit]));
  const feelsLike = Math.round(current.feels_like[tempUnit]);

  return (
    <div className="current-weather">
      <div className="current-location">
        <div className="current-location-heading">
          <h2 className="current-city">{location.name}</h2>
          {locationAction}
        </div>
        <p className="current-region">
          {[location.region, location.country].filter(Boolean).join(', ')}
        </p>
        <p className="current-meta">
          <span className="current-date">{formatted}</span>
          {localTime && (
            <span className="current-clock" title="Local time">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <polyline points="12 7 12 12 15.5 14" />
              </svg>
              {localTime} local
            </span>
          )}
        </p>
      </div>

      <div className="current-main">
        <div className="current-reading">
          <div
            className="current-temp"
            data-wide={temperature.length > 2 || undefined}
            data-leading-digit={temperature[0]}
          >
            <span className="current-temp-value">{temperature}</span>
            <span className="current-temp-deg">&deg;</span>
          </div>
          <p className="current-condition">{current.condition.text}</p>
        </div>

        <picture className="current-visual">
          <source media="(prefers-reduced-motion: reduce)" srcSet={getWeatherIcon(current.condition.id, current.is_day)} />
          <img src={iconUrl} alt="" width="160" height="160" />
        </picture>
      </div>

      <div>
        <dl className="current-stats" aria-label="Temperature comparisons">
          {hi !== null && (
            <div className="current-stat-high">
              <dt><ArrowUp aria-hidden="true" />High</dt>
              <dd>{hi}&deg;</dd>
            </div>
          )}
          {lo !== null && (
            <div className="current-stat-low">
              <dt><ArrowDown aria-hidden="true" />Low</dt>
              <dd>{lo}&deg;</dd>
            </div>
          )}
          <div>
            <dt><Thermometer aria-hidden="true" />Feels like</dt>
            <dd>{feelsLike}&deg;</dd>
          </div>
        </dl>
        {children}
      </div>

      {freshness && <div className="current-freshness">{freshness}</div>}
    </div>
  );
}
