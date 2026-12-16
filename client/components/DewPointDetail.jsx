import MetricDetailLayout from './MetricDetailLayout';
import DetailReading from './DetailReading';
import DetailHourlyChart from './DetailHourlyChart';
import {
  DEW_POINT_BANDS, formatDewPoint, formatDewPointBand, getDewPointBand, getHourlyDewPoints,
} from '../utils/comfortUtils';

export default function DewPointDetail({ heading, headingId, current, forecastDays, localtime, tempUnit }) {
  const band = getDewPointBand(current.dewpoint.c);
  const dewPoint = formatDewPoint(current.dewpoint[tempUnit], tempUnit);
  const air = current.temp?.[tempUnit];
  const gap = Number.isFinite(air) ? air - current.dewpoint[tempUnit] : null;
  const hours = getHourlyDewPoints(forecastDays, localtime, tempUnit);

  return (
    <MetricDetailLayout
      overview={
        <DetailReading heading={heading} headingId={headingId} kind="dewpoint" label="Current dew point" value={dewPoint} status={band?.label}>
          <dl className="dew-point-context">
            {Number.isFinite(air) && <div><dt>Air temperature</dt><dd>{formatDewPoint(air, tempUnit)}</dd></div>}
            {Number.isFinite(current.humidity) && <div><dt>Relative humidity</dt><dd>{current.humidity}%</dd></div>}
            {Number.isFinite(gap) && gap >= 0 && <div><dt>Air temp − dew point</dt><dd>{formatDewPoint(gap, tempUnit)}</dd></div>}
          </dl>
        </DetailReading>
      }
    >
      <section className="detail-card dew-point-card" aria-labelledby="dew-point-reading-guide">
        <h3 id="dew-point-reading-guide">How to read it</h3>
        <p>Dew point is the temperature the air would have to cool to for water vapor to start condensing.</p>
        <p>Higher dew points mean more moisture in the air and can feel muggier in warm weather. Relative humidity changes with air temperature, even when the amount of moisture stays the same.</p>
        {Number.isFinite(gap) && gap >= 0 && (
          <p>A small gap between the air temperature and dew point means the air is close to saturation. Dew can form on surfaces that cool to the dew point.</p>
        )}
      </section>

      {hours.length > 0 && (
        <DetailHourlyChart
          hours={hours}
          series={[
            { label: 'Dew point', getValue: (hour) => hour.dewpoint?.[tempUnit] },
            { label: 'Air temperature', getValue: (hour) => hour.temp?.[tempUnit] },
          ]}
          unit={`°${tempUnit.toUpperCase()}`}
        />
      )}

      <section className="detail-card dew-point-card" aria-labelledby="dew-point-scale">
        <h3 id="dew-point-scale">Comfort scale</h3>
        <p>Use these ranges as a guide to how humid the air may feel.</p>
        <ul className="dew-point-scale">
          {DEW_POINT_BANDS.map((level) => (
            <li key={level.label} aria-current={level === band ? 'true' : undefined}>
              <strong>{level.label}</strong>
              <span>{formatDewPointBand(level, tempUnit)}</span>
              <p>{level.description}</p>
            </li>
          ))}
        </ul>
      </section>

    </MetricDetailLayout>
  );
}
