import { forwardRef } from 'react';
import { getWeatherIcon } from '../utils/weatherIcon';

const PALETTES = {
  clear: ['#171720', '#fbbf24'],
  night: ['#111825', '#86c3db'],
  cloudy: ['#171e28', '#a9b7c9'],
  rainy: ['#0d1927', '#7dd3fc'],
  snowy: ['#14202d', '#bae6fd'],
  stormy: ['#1b1629', '#c084fc'],
};

const ShareCard = forwardRef(function ShareCard({ data, tempUnit, mood, domain }, ref) {
  const { location, current, daily } = data;
  const [surface, accent] = PALETTES[mood === 'clear' && !current.is_day ? 'night' : mood] ?? PALETTES.clear;
  const temperature = Math.round(current.temp[tempUnit]);
  const today = daily?.[0];
  const stats = [
    ['Feels like', current.feels_like?.[tempUnit]],
    ['High', today?.high?.[tempUnit]],
    ['Low', today?.low?.[tempUnit]],
  ].filter(([, value]) => Number.isFinite(value));
  const localTime = new Date(location.localtime?.replace(' ', 'T'));
  const observed = Number.isNaN(localTime.valueOf()) ? null : localTime.toLocaleString('en', {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  });

  return (
    <div className="share-poster-source" aria-hidden="true">
      <article className="share-poster" ref={ref} style={{
        '--poster-accent': accent,
        background: `radial-gradient(ellipse at 85% 34%, ${accent}35, transparent 55%), linear-gradient(155deg, ${surface}, #090c13 86%)`,
      }}>
        <header className="share-poster-brand">
          <img src="/pwa-192x192.png" alt="" width="36" height="36" />
          Nimbus
        </header>
        <div className="share-poster-place">
          <h2>{location.name}</h2>
          <p>{[location.region, location.country].filter(Boolean).join(', ')}</p>
        </div>
        <div className="share-poster-reading">
          <p className="share-poster-temp">{temperature}<sup>°{tempUnit.toUpperCase()}</sup></p>
          <img src={getWeatherIcon(current.condition.id, current.is_day)} alt="" width="174" height="174" />
        </div>
        <p className="share-poster-condition">{current.condition.text}</p>
        {stats.length > 0 && (
          <dl className="share-poster-stats">
            {stats.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{Math.round(value)}°</dd>
              </div>
            ))}
          </dl>
        )}
        <footer className="share-poster-footer">
          {observed && <p>{observed} local</p>}
          <p className="share-poster-domain">{domain}</p>
        </footer>
      </article>
    </div>
  );
});

export default ShareCard;
