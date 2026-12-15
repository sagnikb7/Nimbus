import { useState } from 'react';
import DetailReading from './DetailReading';
import PrecipHourlyGraph from './PrecipHourlyGraph';
import { getWeatherIcon } from '../utils/weatherIcon';
import {
  PRECIP_INTENSITY_LEVELS,
  getPrecipIntensity,
  getPrecipType,
  precipTypeLabel,
  getHourlyPrecip,
  getTodayPrecipTotal,
  getPeakPrecipHour,
  getPrecipSummary,
  fmtMm,
} from '../utils/precipUtils';
import { formatHour } from '../utils/chart';

const EDU_BLOCKS = [
  {
    title: 'What "chance of rain" means',
    body: 'It’s the probability that measurable precipitation (at least 0.1 mm) falls at a given spot during that hour. 60% means 6 in 10 chance it rains where you are — not that it rains 60% of the time.',
  },
  {
    title: 'Rain vs snow',
    body: 'Snow is fluffy — roughly 1 cm of snow melts down to only about 1 mm of water. So a modest water amount can still mean a lot of snow on the ground.',
  },
  {
    title: 'Why it matters',
    body: 'Precipitation drives your plans: umbrella or not, driving safety, flooding risk, and how cold a day feels. Checking amount and chance together beats a single icon.',
  },
];

export default function PrecipDetail({ current, forecastDays, localtime }) {
  const [eduOpen, setEduOpen] = useState(false);
  const nowMm = Number(current.precip_mm) || 0;
  const type = getPrecipType(current.condition?.id);
  const raining = nowMm >= 0.1 || type !== 'none';

  const hours = getHourlyPrecip(forecastDays, localtime);
  const nowChance = hours[0]?.chance ?? forecastDays?.[0]?.chance_of_rain ?? 0;
  const { mm: todayMm, snow_cm: todaySnow } = getTodayPrecipTotal(forecastDays);
  const peak = getPeakPrecipHour(hours);
  const level = getPrecipIntensity(peak?.precip_mm);
  const maxChance = hours.length ? Math.max(...hours.map((h) => h.chance)) : (forecastDays?.[0]?.chance_of_rain ?? 0);
  const summary = getPrecipSummary(current, forecastDays, localtime);

  const days = forecastDays || [];
  const maxDayChance = Math.max(1, ...days.map((d) => d.chance_of_rain ?? 0));

  return (
    <>
      <DetailReading
        kind="precip"
        label="Current precipitation"
        value={raining ? fmtMm(nowMm) : 'Dry'}
        unit={raining ? 'mm' : undefined}
        status={raining ? precipTypeLabel(type) : undefined}
      >
        <p className="detail-reading-meta">{nowChance}% chance this hour</p>
      </DetailReading>

      {/* At a glance */}
      <div className="precip-card">
        <h3 className="precip-section-title">At a glance</h3>
        <p className="precip-summary-text">{summary}</p>
      </div>

      {/* Hourly graph */}
      <PrecipHourlyGraph forecastDays={forecastDays} localtime={localtime} />

      <section className="precip-card weather-detail-wide" aria-labelledby="precip-guide-title">
        <h3 id="precip-guide-title" className="precip-section-title">Hourly precipitation scale</h3>
        <p className="precip-summary-text">
          Over one hour, 0.1 mm is like a sprinkle and 2 mm is like a light shower.
          Each millimetre equals 1 litre of water per square metre. For snow, this is the
          amount of water it would melt into.
        </p>
        {level && peak.precip_mm > 0 && (
          <p className="precip-guide-reading">
            Wettest forecast hour · <strong>{peak.precip_mm} mm at {formatHour(peak.time)}</strong>
          </p>
        )}
        <ul className="precip-ladder">
          {PRECIP_INTENSITY_LEVELS.map((band) => {
            const range = band.min === 0 ? `Under ${band.max}`
              : band.max === Infinity ? `${band.min}+`
              : `${band.min} to under ${band.max}`;

            return (
              <li
                className={`precip-ladder-step${band === level ? ' active' : ''}`}
                aria-current={band === level ? 'true' : undefined}
                key={band.key}
              >
                <span className="precip-ladder-label">{band.label}</span>
                <span className="precip-ladder-range">{range} mm</span>
                <span className="precip-ladder-description">{band.description}</span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Today's summary */}
      <div className="precip-card">
        <h3 className="precip-section-title">Today&apos;s Summary</h3>
        <div className="precip-stat-grid">
          <div className="precip-stat-item">
            <span className="precip-stat-value">{fmtMm(todayMm)}</span>
            <span className="precip-stat-label">Total (mm)</span>
          </div>
          <div className="precip-stat-item">
            <span className="precip-stat-value">{maxChance}%</span>
            <span className="precip-stat-label">Max Chance</span>
          </div>
          <div className="precip-stat-item">
            <span className="precip-stat-value">{peak && peak.precip_mm > 0 ? formatHour(peak.time) : '--'}</span>
            <span className="precip-stat-label">Wettest Hour</span>
          </div>
          {todaySnow > 0 ? (
            <div className="precip-stat-item">
              <span className="precip-stat-value">{fmtMm(todaySnow)}</span>
              <span className="precip-stat-label">Snow (cm)</span>
            </div>
          ) : (
            <div className="precip-stat-item">
              <span className="precip-stat-value">{current.humidity}%</span>
              <span className="precip-stat-label">Humidity</span>
            </div>
          )}
        </div>
      </div>

      {/* Multi-day outlook */}
      {days.length > 0 && (
        <div className="precip-card">
          <h3 className="precip-section-title">{days.length}-Day Outlook</h3>
          <div className="precip-days">
            {days.map((d, i) => {
              const date = new Date(d.date + 'T00:00:00');
              const name = i === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' });
              const chance = d.chance_of_rain ?? 0;
              const icon = d.condition.icon_url || getWeatherIcon(d.condition.id, 1);
              return (
                <div className="precip-day-row" key={d.date}>
                  <span className="precip-day-name">{name}</span>
                  <img className="precip-day-icon" src={icon} alt="" />
                  <span className="precip-day-bar-track">
                    <span className="precip-day-bar" style={{ width: `${(chance / maxDayChance) * 100}%` }} />
                  </span>
                  <span className="precip-day-chance">{chance}%</span>
                  <span className="precip-day-extra">
                    {d.total_snow_cm > 0
                      ? `${fmtMm(d.total_snow_cm)} cm`
                      : (d.chance_of_snow ?? 0) > 0
                        ? `${d.chance_of_snow}% snow`
                        : ''}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Educational */}
      <div className="precip-card weather-detail-wide">
        <button className="precip-edu-toggle" onClick={() => setEduOpen((o) => !o)}>
          Learn about precipitation
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: eduOpen ? 'rotate(180deg)' : 'none' }}>
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
        {eduOpen && (
          <div className="precip-edu-content">
            {EDU_BLOCKS.map((block) => (
              <div className="precip-edu-block" key={block.title}>
                <h5 className="precip-edu-title">{block.title}</h5>
                <p className="precip-edu-body">{block.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
