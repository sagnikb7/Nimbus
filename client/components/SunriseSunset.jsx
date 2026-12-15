import { SUN_ICONS } from '../utils/weatherIcon';
import { parseTime } from '../utils/atmosphere';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function fmtDuration(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export default function SunriseSunset({ astro, nextAstro, localtime }) {
  const sunriseMin = parseTime(astro.sunrise);
  const sunsetMin = parseTime(astro.sunset);
  if (Number.isNaN(sunriseMin) || Number.isNaN(sunsetMin)) return null;

  const now = new Date(localtime);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  // Determine which window we're in and the arc's endpoints
  let mode, startMin, endMin;
  let nightSunrise = astro.sunrise;
  if (nowMin < sunriseMin) {
    // Pre-dawn: night running from (approx) yesterday's sunset to today's sunrise
    mode = 'night';
    startMin = sunsetMin - 1440;
    endMin = sunriseMin;
  } else if (nowMin <= sunsetMin) {
    // Daytime
    mode = 'day';
    startMin = sunriseMin;
    endMin = sunsetMin;
  } else {
    // Evening: night from today's sunset to tomorrow's sunrise
    mode = 'night';
    startMin = sunsetMin;
    const nextSunriseMin = parseTime(nextAstro?.sunrise);
    endMin = sunriseMin + 1440;
    if (Number.isFinite(nextSunriseMin)) {
      endMin = nextSunriseMin + 1440;
      nightSunrise = nextAstro.sunrise;
    }
  }

  const progress = endMin > startMin ? clamp((nowMin - startMin) / (endMin - startMin), 0, 1) : 0;

  let remaining = endMin - nowMin;
  if (remaining < 0) remaining += 1440;
  const countdownText = fmtDuration(remaining);

  const leftLabel = mode === 'day' ? 'Sunrise' : 'Sunset';
  const rightLabel = mode === 'day' ? 'Sunset' : 'Sunrise';
  const leftTime = mode === 'day' ? astro.sunrise : astro.sunset;
  const rightTime = mode === 'day' ? astro.sunset : nightSunrise;

  const headlineIcon = mode === 'day' ? SUN_ICONS.sunset : SUN_ICONS.sunrise;
  const daylight = mode === 'day' ? fmtDuration(sunsetMin - sunriseMin) : null;

  return (
    <div className="sun-timeline">
      <div className="sun-headline">
        <span className="sun-headline-art">
          <img className="sun-headline-icon" src={headlineIcon} alt="" />
        </span>
        <span className="sun-headline-text">
          {rightLabel} in <strong>{countdownText}</strong>
        </span>
      </div>

      <div className="sun-track">
        <div className="sun-fill" style={{ width: `${progress * 100}%` }} />
        <div className={`sun-dot${mode === 'night' ? ' night' : ''}`} style={{ left: `${progress * 100}%` }} />
      </div>

      <div className="sun-labels">
        <span className="sun-label sun-label--left">
          <span className="sun-label-name">{leftLabel}</span>
          <span className="sun-label-time">{leftTime}</span>
        </span>
        <span className="sun-label sun-label--right">
          <span className="sun-label-name">{rightLabel}</span>
          <span className="sun-label-time">{rightTime}</span>
        </span>
      </div>

      {daylight && <p className="sun-daylight">{daylight} of daylight</p>}
    </div>
  );
}
