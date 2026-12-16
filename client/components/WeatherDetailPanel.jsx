import { useId } from 'react';
import AQIDetail from './AQIDetail';
import AtmosphereMetricDetail from './AtmosphereMetricDetail';
import DetailDialog from './DetailDialog';
import DewPointDetail from './DewPointDetail';
import MoonDetail from './MoonDetail';
import PrecipDetail from './PrecipDetail';
import WindDetail from './WindDetail';
import { getWeatherDetailNeighbors } from '../utils/weatherDetailPages';

const DETAIL_COMPONENTS = {
  aqi: AQIDetail,
  dewpoint: DewPointDetail,
  moon: MoonDetail,
  precip: PrecipDetail,
  wind: WindDetail,
};

export default function WeatherDetailPanel({ id, pages, weather, moon, now, tempUnit, onNavigate, onClose }) {
  const headingId = useId();
  const active = pages.find((page) => page.id === id);
  if (!active) return null;

  const Detail = Object.hasOwn(DETAIL_COMPONENTS, id) ? DETAIL_COMPONENTS[id] : AtmosphereMetricDetail;
  const { previous, next } = getWeatherDetailNeighbors(pages, id);
  const { current, daily, location } = weather;

  return (
    <DetailDialog
      title={active.title}
      contentTitleId={headingId}
      closeLabel={`Close ${active.title.toLowerCase()} details`}
      previous={previous}
      next={next}
      onNavigate={onNavigate}
      onClose={onClose}
    >
      <Detail
        key={id}
        metric={id}
        heading={active.title}
        headingId={headingId}
        current={current}
        airQuality={current.air_quality}
        forecastDays={daily ?? []}
        localtime={location.localtime}
        city={location.name}
        latitude={location.lat}
        longitude={location.lon}
        timeZone={location.timezone}
        moon={moon}
        now={now}
        tempUnit={tempUnit}
      />
    </DetailDialog>
  );
}
