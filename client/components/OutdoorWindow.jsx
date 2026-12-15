import { useState } from 'react';
import { Footprints, PersonRunning, Route } from 'lucide-react';
import {
  describeOutdoorWindow, formatOutdoorWindow, getOutdoorWindow, OUTDOOR_ACTIVITIES,
} from '../utils/outdoorWindow';

const activityIcons = { walk: Footprints, run: PersonRunning, commute: Route };

export default function OutdoorWindow({ weather, now, aqi }) {
  const [selected, setSelected] = useState('walk');
  const result = getOutdoorWindow(weather, selected, now);
  const label = OUTDOOR_ACTIVITIES[selected].label.toLowerCase();
  const aqiReading = aqi.numeric != null ? aqi.numeric : aqi.level?.label;
  const aqiLabel = aqi.numeric != null && aqi.level ? ` · ${aqi.level.label}` : '';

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

      <div className="outdoor-window-result" aria-live="polite">
        {result.kind === 'window' ? (
          <>
            <p className="outdoor-window-time">Best weather window for a {label} · {formatOutdoorWindow(result)}</p>
            <p>{describeOutdoorWindow(result.slots)}</p>
          </>
        ) : result.kind === 'rough' ? (
          <>
            <p className="outdoor-window-time">No good weather window in the next 12 hours</p>
            <p>Check the hourly forecast and any active weather alerts before heading out.</p>
          </>
        ) : (
          <>
            <p className="outdoor-window-time">Not enough hourly data to compare</p>
            <p>A complete forecast window is needed for a {label}.</p>
          </>
        )}
      </div>

      {aqiReading != null && (
        <p className="outdoor-window-aqi">Current AQI · <strong>{aqiReading}{aqiLabel}</strong></p>
      )}
    </section>
  );
}
