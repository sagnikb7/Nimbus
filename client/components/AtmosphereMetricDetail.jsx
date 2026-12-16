import MetricDetailLayout from './MetricDetailLayout';
import DetailReading from './DetailReading';
import DetailHourlyChart from './DetailHourlyChart';
import {
  ATMOSPHERE_METRICS, formatMetricNumber, formatVisibilityReading, getUpcomingMetricHours,
  getUVBand, getVisibilityBand, UV_BANDS, VISIBILITY_BANDS,
} from '../utils/atmosphereMetrics';

export default function AtmosphereMetricDetail({ heading, headingId, metric, current, forecastDays, localtime }) {
  const config = ATMOSPHERE_METRICS[metric];
  const reading = current[metric];
  const hours = getUpcomingMetricHours(forecastDays, localtime, metric);
  const uvBand = metric === 'uv' ? getUVBand(reading) : null;
  const visibilityBand = metric === 'visibility_km' ? getVisibilityBand(reading) : null;
  const visibilityReading = metric === 'visibility_km' ? formatVisibilityReading(reading) : null;
  const dailyUV = metric === 'uv' ? forecastDays?.[0]?.uv : null;
  const uvChartMax = metric === 'uv'
    ? Math.max(4, Math.ceil(Math.max(...hours.map((hour) => hour.uv ?? 0)) / 4) * 4)
    : null;
  const pressures = metric === 'pressure_mb' ? hours.map((hour) => hour.pressure_mb).filter(Number.isFinite) : [];
  const pressureChange = pressures.length > 1 ? pressures.at(-1) - pressures[0] : null;

  return (
    <MetricDetailLayout
      overview={
        <DetailReading
          heading={heading}
          headingId={headingId}
          kind={metric}
          label={`Current ${metric === 'uv' ? config.title : config.title.toLowerCase()}`}
          value={visibilityReading?.value ?? formatMetricNumber(reading)}
          unit={visibilityReading?.unit ?? config.unit}
          status={uvBand?.label ?? visibilityBand?.label}
        >
          {Number.isFinite(dailyUV) && <p className="detail-reading-meta">Today’s forecast peak · {formatMetricNumber(dailyUV)}</p>}
        </DetailReading>
      }
    >
      <section className="detail-card detail-prose">
        <h3>At a glance</h3>
        <p>{config.summary}</p>
        <p>{config.guide}</p>
        {pressureChange !== null && (
          <p className="detail-reading-meta">
            {new Intl.NumberFormat('en', { signDisplay: 'exceptZero', maximumFractionDigits: 1 }).format(pressureChange)} hPa across the hours shown
          </p>
        )}
      </section>

      {visibilityBand && (
        <section className="detail-card visibility-guide weather-detail-wide" aria-labelledby="visibility-guide-title">
          <h3 id="visibility-guide-title">Visibility guide</h3>
          <p className="visibility-guide-current">{visibilityBand.label} · {visibilityBand.guidance}</p>
          <ol className="visibility-guide-bands" aria-label="Visibility distance bands">
            {VISIBILITY_BANDS.map((band) => (
              <li key={band.label} aria-current={band === visibilityBand ? 'true' : undefined}>
                <span className="visibility-guide-step" aria-hidden="true" />
                <strong>{band.label}</strong>
                <span>{band.range}</span>
              </li>
            ))}
          </ol>
          <p className="visibility-guide-note">Conditions can change quickly. In dense fog, slow down, use low-beam lights, and leave extra space. <a href="https://www.weather.gov/safety/fog-driving" target="_blank" rel="noreferrer">NWS driving guidance</a></p>
        </section>
      )}

      {hours.length > 0 && (
        <DetailHourlyChart
          hours={hours}
          series={[{ label: config.title, getValue: (hour) => hour[metric] }]}
          unit={config.unit === '%' || !config.unit ? config.unit : ` ${config.unit}`}
          bounds={config.unit === '%' ? [0, 100] : uvChartMax ? [0, uvChartMax] : undefined}
          floor={metric === 'visibility_km' ? 0 : undefined}
          className={uvBand ? '' : 'weather-detail-wide'}
        />
      )}

      {uvBand && (
        <section className="detail-card">
          <h3>UV index scale</h3>
          <ul className="metric-scale">
            {UV_BANDS.map((band) => (
              <li key={band.label} aria-current={band === uvBand ? 'true' : undefined}>
                <strong>{band.label}</strong><span>{band.range}</span>
              </li>
            ))}
          </ul>
          <p className="detail-reading-meta"><a href="https://www.who.int/News-Room/Questions-and-Answers/Item/Radiation-the-Ultraviolet-%28Uv%29-Index" target="_blank" rel="noreferrer">WHO UV index guidance</a></p>
        </section>
      )}

    </MetricDetailLayout>
  );
}
