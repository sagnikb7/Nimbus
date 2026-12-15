import { useState } from 'react';
import { CloudRain, DropletOff, Footprints, Moon, PersonRunning, Route, Snowflake, Sun, Wind } from 'lucide-react';
import {
  formatOutdoorWindow, getOutdoorConditions, getOutdoorWindow, OUTDOOR_ACTIVITIES,
} from '../utils/outdoorWindow';

const activityIcons = { walk: Footprints, run: PersonRunning, commute: Route };
const conditionIcons = { dry: DropletOff, precip: CloudRain, snow: Snowflake, wind: Wind, uv: Sun, dark: Moon };

export default function OutdoorWindow({ weather, now, aqi }) {
  const [selected, setSelected] = useState('walk');
  const result = getOutdoorWindow(weather, selected, now);
  const label = OUTDOOR_ACTIVITIES[selected].label;

  return (
    <section className="outdoor-window" aria-labelledby="outdoor-window-title">
      <header className="outdoor-window-header">
        <h3 id="outdoor-window-title">Best time to go out</h3>
        <div className="outdoor-activities" role="group" aria-label="Activity">
          {Object.entries(OUTDOOR_ACTIVITIES).map(([id, activity]) => {
            const Icon = activityIcons[id];
            return (
              <button
                type="button"
                key={id}
                aria-label={activity.label}
                title={activity.label}
                aria-pressed={selected === id}
                onClick={() => setSelected(id)}
              >
                <Icon aria-hidden="true" size={18} />
              </button>
            );
          })}
        </div>
      </header>

      <div className="outdoor-window-result" aria-live="polite" aria-atomic="true">
        <div className="outdoor-window-summary">
          {result.kind === 'window' ? (
            <p className="outdoor-window-recommendation">
              <strong className="outdoor-window-time">{formatOutdoorWindow(result)}</strong>
              <span>{label}</span>
            </p>
          ) : (
            <p className="outdoor-window-message">
              {label} · {result.kind === 'rough' ? 'No recommended window' : 'Not enough forecast data'}
            </p>
          )}

          {aqi.level && (
            <p className="outdoor-window-aqi" data-level={aqi.level.index}>
              <span>Current AQI</span>
              {aqi.numeric != null && <strong>{aqi.numeric}</strong>}
              <span className="outdoor-window-aqi-level">{aqi.level.label}</span>
            </p>
          )}
        </div>

        {result.kind === 'window' && (
          <ul className="outdoor-window-conditions" role="list">
            {getOutdoorConditions(result.slots).map(({ kind, text }) => {
              const Icon = conditionIcons[kind];
              return <li key={kind}><Icon aria-hidden="true" size={15} />{text}</li>;
            })}
          </ul>
        )}
        {result.kind === 'rough' && <p>Check the next 12 hours and any weather alerts.</p>}
      </div>
    </section>
  );
}
