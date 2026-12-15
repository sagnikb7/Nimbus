import { expect, it } from 'vitest';
import { getAQITileAlert, getWeatherTileAlerts } from './weatherTileAlerts';

it('flags high UV, strong gusts and very low visibility, without changing informational tiles', () => {
  const alerts = getWeatherTileAlerts({
    uv: 6, wind: { speed_kph: 10, gust_kph: 89 }, visibility_km: 0.4,
    cloud_cover: 100, humidity: 100, pressure_mb: 900,
  });
  expect(alerts.uv).toMatchObject({ label: 'High UV', severe: false });
  expect(alerts.wind).toMatchObject({ label: 'Storm-force gusts', severe: true });
  expect(alerts.visibility_km).toMatchObject({ label: 'Very low visibility', severe: true });
  expect(alerts.cloud_cover).toBeUndefined();
  expect(alerts.humidity).toBeUndefined();
  expect(alerts.pressure_mb).toBeUndefined();
  expect(alerts.moon).toBeUndefined();
});

it('only uses the near-term hourly rain amounts and ignores snowy hours', () => {
  const current = { precip_mm: 65 };
  const time = '2026-12-15 09:30';
  const hour = [
    { time: '2026-12-15 10:00', precip_mm: 7.6 },
    { time: '2026-12-15 11:00', precip_mm: 50, snow_cm: 2 },
    { time: '2026-12-15 14:00', precip_mm: 70 },
  ];
  expect(getWeatherTileAlerts(current, [{ hour }], time).precip).toMatchObject({ label: 'Heavy rain forecast', severe: false });
  expect(getWeatherTileAlerts(current, [{ hour: hour.slice(1) }], time).precip).toBeNull();
  expect(getWeatherTileAlerts(current).precip).toBeNull();
});

it('retains the AQI color and promotes higher categories', () => {
  const level = { label: 'Very Unhealthy', color: 'purple' };
  expect(getAQITileAlert(level, 50)).toBeNull();
  expect(getAQITileAlert(level, 201)).toEqual({ ...level, severe: true });
});
