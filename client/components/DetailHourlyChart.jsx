import { useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMetricHour, formatMetricNumber } from '../utils/atmosphereMetrics';
import { getChartPath, getChartRange } from '../utils/detailChart';

const axisHour = new Intl.DateTimeFormat('en', { timeZone: 'UTC', hour: 'numeric' });
const getAxisHour = (time) => axisHour.format(new Date(`${time.slice(0, 16).replace(' ', 'T')}Z`));
const navigation = { ArrowLeft: -1, ArrowRight: 1 };

export default function DetailHourlyChart({ hours, series, unit = '', bounds, floor, className = '' }) {
  const headingId = useId();
  const markers = useRef([]);
  const [selected, setSelected] = useState(() => Math.max(0, hours.findIndex((hour) => Number.isFinite(series[0].getValue(hour)))));
  const index = Math.min(selected, hours.length - 1);
  const activeHour = hours[index];
  const values = series.flatMap(({ getValue }) => hours.map(getValue)).filter(Number.isFinite);
  const [min, max] = getChartRange(values, bounds, floor);
  const y = (value) => (1 - (value - min) / (max - min)) * 100;
  const grid = [0, 25, 50, 75, 100];
  const ticks = grid.map((position) => max - (position / 100) * (max - min));
  const labelStep = Math.ceil(hours.length / 4);
  const formatValue = (value) => Number.isFinite(value) ? `${formatMetricNumber(value)}${unit}` : '—';

  function move(event, position) {
    const delta = navigation[event.key];
    if (!delta) return;
    event.preventDefault();
    const next = Math.max(0, Math.min(hours.length - 1, position + delta));
    markers.current[next]?.focus();
  }

  return (
    <section className={`detail-card hourly-chart-card ${className}`} aria-labelledby={headingId}>
      <h3 id={headingId}>Hourly outlook</h3>
      <div className="detail-chart-readout" aria-live="polite">
        <div className="detail-chart-nav">
          <button type="button" aria-label="Previous hour" disabled={index === 0} onClick={() => setSelected(index - 1)}>
            <ChevronLeft aria-hidden="true" />
          </button>
          <time dateTime={activeHour.time.replace(' ', 'T')}>{formatMetricHour(activeHour.time)}</time>
          <button type="button" aria-label="Next hour" disabled={index === hours.length - 1} onClick={() => setSelected(index + 1)}>
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
        {series.map(({ label, getValue }, seriesIndex) => (
          <span className={`detail-chart-series series-${seriesIndex}`} key={label}>
            <span aria-hidden="true" className="detail-chart-swatch" />
            <span>{label}</span>
            <strong>{formatValue(getValue(activeHour))}</strong>
          </span>
        ))}
      </div>

      <div className="detail-chart" style={{ '--chart-columns': hours.length }}>
        <div className="detail-chart-axis" aria-hidden="true">
          {ticks.map((tick) => <span key={tick}>{formatMetricNumber(tick)}</span>)}
        </div>
        <div className="detail-chart-plot">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {grid.map((line) => (
              <line className="detail-chart-gridline" key={line} x1="0" x2="100" y1={line} y2={line} vectorEffect="non-scaling-stroke" />
            ))}
            {series.map(({ label, getValue }, seriesIndex) => (
              <path
                className={`detail-chart-line series-${seriesIndex}`}
                d={getChartPath(hours.map(getValue), min, max)}
                key={label}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          <div className="detail-chart-markers" role="group" aria-label="Choose a forecast hour">
            {hours.map((hour, position) => (
              <button
                key={hour.time_epoch || hour.time}
                type="button"
                ref={(element) => { markers.current[position] = element; }}
                className="detail-chart-marker"
                aria-label={formatMetricHour(hour.time)}
                aria-pressed={position === index}
                tabIndex={position === index ? 0 : -1}
                onFocus={() => setSelected(position)}
                onClick={() => setSelected(position)}
                onKeyDown={(event) => move(event, position)}
              >
                {series.map(({ label, getValue }, seriesIndex) => {
                  const value = getValue(hour);
                  if (!Number.isFinite(value)) return null;
                  return <span aria-hidden="true" className={`detail-chart-dot series-${seriesIndex}`} style={{ top: `${y(value)}%` }} key={label} />;
                })}
              </button>
            ))}
          </div>
        </div>
        <div className="detail-chart-times" aria-hidden="true">
          {hours.map((hour, position) => (
            <span key={hour.time_epoch || hour.time}>
              {position % labelStep === 0 ? getAxisHour(hour.time) : ''}
            </span>
          ))}
        </div>
      </div>

      <details className="detail-chart-values">
        <summary>Hourly readings</summary>
        <table className="detail-table">
          <thead><tr><th scope="col">Local time</th>{series.map(({ label }) => <th scope="col" key={label}>{label}</th>)}</tr></thead>
          <tbody>
            {hours.map((hour) => (
              <tr key={hour.time_epoch || hour.time}>
                <th scope="row">{formatMetricHour(hour.time)}</th>
                {series.map(({ label, getValue }) => <td key={label}>{formatValue(getValue(hour))}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
