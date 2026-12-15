const assert = require('node:assert/strict');
const { once } = require('node:events');
const path = require('node:path');
const { test } = require('node:test');
const express = require('express');
const { chromium } = require('playwright');

const location = {
  name: 'Kolkata', region: 'West Bengal', country: 'India', lat: 22.57, lon: 88.36,
  localtime: '2026-12-16 00:19', timezone: 'Asia/Kolkata',
};
const current = {
  temp: { c: 14, f: 57 }, feels_like: { c: 13, f: 55 },
  condition: { id: 1000, text: 'Clear' }, is_day: 0,
  wind: { speed_kph: 6, dir: 'NNE', degree: 25, gust_kph: 8 },
  humidity: 87, uv: 0, precip_mm: 0, visibility_km: 10, pressure_mb: 1018,
  dewpoint: { c: 11.6, f: 53 }, cloud_cover: 0, air_quality: { pm2_5: 20 },
};
const provider = 'open-meteo';
const daily = [{
  date: '2026-12-16', high: { c: 23, f: 73 }, low: { c: 14, f: 57 },
  condition: current.condition, chance_of_rain: 0,
  astro: { sunrise: '6:08 AM', sunset: '4:53 PM' },
  hour: Array.from({ length: 24 }, (_, hour) => ({
    ...current, time: `2026-12-16 ${String(hour).padStart(2, '0')}:00`, chance_of_rain: 0,
  })),
}];

test('production dashboard, detail dialog, and installed theme metadata', { timeout: 30000 }, async (t) => {
  const app = express();
  app.get('/api/providers', (req, res) => res.json([{ id: provider, label: 'Open-Meteo', available: true }]));
  app.get('/api/weather', (req, res) => res.json({ provider, location, current, daily, alerts: [] }));
  app.use(express.static(path.resolve(__dirname, '../dist')));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;

  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    colorScheme: 'dark', reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  await page.clock.setFixedTime(new Date('2026-12-15T18:49:00Z'));
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.goto(`${origin}/?lat=22.57&lon=88.36`);

  const currentCard = page.locator('.current-weather');
  const metrics = page.locator('.weather-metrics');
  await currentCard.getByRole('heading', { name: 'Kolkata' }).waitFor();
  await page.waitForFunction(() => document.querySelector('.dashboard-scroll').style.getPropertyValue('--dashboard-header-height'));
  const daylight = await page.locator('.sun-timeline').boundingBox();
  assert(daylight.y + daylight.height <= 844, 'Daylight fits on the opening screen');
  assert((await metrics.boundingBox()).y >= 843.5, 'Metrics begin below the opening screen');

  const readingStack = currentCard.locator('.current-reading');
  const temperature = await readingStack.locator('.current-temp').boundingBox();
  const condition = await readingStack.getByText('Clear', { exact: true }).boundingBox();
  const artwork = await currentCard.locator('.current-visual').boundingBox();
  assert(condition.y >= temperature.y + temperature.height, 'Condition sits under the temperature');
  assert(condition.x + condition.width <= artwork.x, 'Artwork has a separate column');
  const cells = await currentCard.locator('.current-stats > div').evaluateAll((elements) =>
    elements.map((element) => ({
      y: element.getBoundingClientRect().y,
      label: element.querySelector('dt').textContent,
    }))
  );
  assert.deepEqual(cells.map(({ label }) => label), ['High', 'Low', 'Feels like']);
  assert.equal(new Set(cells.map(({ y }) => y)).size, 1, 'Temperature comparisons stay together on a narrow phone');
  const comparisons = await currentCard.locator('.current-stats').boundingBox();
  const outdoor = await currentCard.locator('.outdoor-window').boundingBox();
  assert.equal(comparisons.x, condition.x, 'The temperature group shares the main reading’s left edge');
  const dividerGap = outdoor.y - (comparisons.y + comparisons.height);
  assert(dividerGap >= 12 && dividerGap <= 20, 'The temperature group stays close to the outdoor divider');

  for (const title of ['Humidity', 'Wind']) {
    await metrics.getByRole('button', { name: new RegExp(title, 'i') }).click();
    await page.getByRole('dialog', { name: title, exact: true }).waitFor();
    await page.keyboard.press('Escape');
  }

  const dewPoint = metrics.getByRole('button', { name: /dew point/i });
  await dewPoint.click();
  const reading = page.locator('.detail-reading');
  const inset = await reading.evaluate((card) => {
    const icon = card.querySelector('.detail-reading-icon');
    return icon.getBoundingClientRect().top - card.getBoundingClientRect().top;
  });
  assert(inset < 24, 'The detail icon is aligned to the card top');
  await page.keyboard.press('Escape');
  await reading.waitFor({ state: 'hidden' });
  assert(await dewPoint.evaluate((button) => button === document.activeElement));

  await page.setViewportSize({ width: 1440, height: 900 });
  assert((await metrics.boundingBox()).x > (await currentCard.boundingBox()).x, 'Metrics sit beside Current weather');
  const response = await page.request.get(`${origin}/manifest.webmanifest`);
  assert.equal((await response.json()).theme_color, '#050508');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await page.waitForFunction(() => [...document.querySelectorAll('meta[name="theme-color"]')]
    .every((meta) => meta.content === '#eef1f8'));
});
