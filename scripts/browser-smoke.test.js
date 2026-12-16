const assert = require('node:assert/strict');
const { once } = require('node:events');
const path = require('node:path');
const { test } = require('node:test');
const express = require('express');
const { chromium } = require('playwright');
const { version } = require('../package.json');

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

async function serveBuild(app, t) {
  app.use(express.static(path.resolve(__dirname, '../dist')));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  return `http://127.0.0.1:${server.address().port}`;
}

async function assertConditionRow(card) {
  const layout = await card.locator('.current-main').evaluate(main => {
    const bounds = main.getBoundingClientRect();
    const reading = main.querySelector('.current-reading').getBoundingClientRect();
    const comparisons = main.querySelector('.current-context').getBoundingClientRect();
    const condition = main.querySelector('.current-condition');
    const row = condition.getBoundingClientRect();
    return {
      spansBothColumns: Math.abs(row.left - bounds.left) <= 1 && Math.abs(row.right - bounds.right) <= 1,
      belowReadings: row.top >= Math.max(reading.bottom, comparisons.bottom),
      fits: condition.scrollWidth <= condition.clientWidth,
    };
  });
  assert.deepEqual(layout, { spansBothColumns: true, belowReadings: true, fits: true });
}

async function assertTemperatureComparisons(card) {
  const temperature = await card.locator('.current-temp').boundingBox();
  const context = await card.locator('.current-context').boundingBox();
  assert(temperature.x + temperature.width <= context.x + 1, 'Temperature precedes supporting readings');
  const baselineGap = await card.locator('.current-main').evaluate(main => {
    function baseline(selector) {
      const marker = document.createElement('span');
      marker.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
      main.querySelector(selector).append(marker);
      const y = marker.getBoundingClientRect().top;
      marker.remove();
      return y;
    }
    return Math.abs(baseline('.current-temp-value') - baseline('.current-stat-feels dd'));
  });
  assert(baselineGap <= 1, `Temperature and Feels like share a text baseline (gap: ${baselineGap}px)`);

  const cells = await card.locator('.current-stats > div').evaluateAll(elements =>
    elements.map(element => ({
      y: element.getBoundingClientRect().y,
      label: element.querySelector('dt').getAttribute('aria-label') || element.querySelector('dt').textContent,
    }))
  );
  assert.deepEqual(cells.map(({ label }) => label), ['High', 'Low', 'Feels like']);
  assert.equal(cells[0].y, cells[1].y, 'High and Low stay on one row');
  assert(cells[1].y < cells[2].y, 'Feels like sits below High and Low');
}

test('production dashboard, detail dialog, and installed theme metadata', { timeout: 30000 }, async (t) => {
  const app = express();
  app.get('/api/providers', (req, res) => res.json([{ id: provider, label: 'Open-Meteo', available: true }]));
  let servedCurrent = current;
  let weatherRequests = 0;
  let weatherFailure = false;
  app.get('/api/weather', (req, res) => {
    weatherRequests += 1;
    if (weatherFailure) return res.status(429).set('Retry-After', '120').json({ error: 'Please retry later.' });
    res.json({ provider, location, current: servedCurrent, daily, alerts: [] });
  });
  const origin = await serveBuild(app, t);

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
  assert.equal(await page.locator('.header').getByRole('button', { name: 'Refresh weather', exact: true }).count(), 0, 'Refresh is outside the header menu');
  assert.equal(await currentCard.locator('.current-refresh').count(), 1, 'Refresh belongs with current conditions');
  const daylight = await page.locator('.sun-timeline').boundingBox();
  assert(daylight.y + daylight.height <= 844, 'Daylight fits on the opening screen');
  assert((await metrics.boundingBox()).y >= 843.5, 'Metrics begin below the opening screen');

  const dashboardCorners = await page.locator('.sun-timeline, .hourly, .forecast, .detail-pill').evaluateAll((cards) =>
    cards.map((card) => {
      const style = getComputedStyle(card);
      return `${style.borderTopLeftRadius}/${style.cornerShape}`;
    })
  );
  assert.equal(new Set(dashboardCorners).size, 1, 'Dashboard panels and metric tiles share the resting top-corner treatment');

  async function assertMetricRows() {
    const tiles = await metrics.locator('.detail-pill').evaluateAll(elements => elements.map(tile => {
      const box = tile.getBoundingClientRect();
      return {
        children: tile.children.length,
        height: box.height,
        textFits: [...tile.children].every(row => {
          const bounds = row.getBoundingClientRect();
          return bounds.width <= box.width - 14 && bounds.height <= parseFloat(getComputedStyle(row).lineHeight) + 1;
        }),
        rows: getComputedStyle(tile).gridTemplateRows.split(' ').length,
        chevron: getComputedStyle(tile, '::after').content,
      };
    }));
    assert(tiles.every(tile => tile.children === 2 && tile.rows === 3 && tile.textFits && tile.chevron !== 'none'), `Every metric has two single-line text rows and a separate chevron: ${JSON.stringify(tiles)}`);
    assert.equal(new Set(tiles.map(tile => Math.round(tile.height))).size, 1, 'Metric tiles share one height');
  }

  for (const width of [320, 390, 405, 478, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await assertMetricRows();
    assert.equal(await currentCard.locator('.current-refresh').isVisible(), width > 576, 'Manual refresh is only visible beyond phone widths');
    const hero = await currentCard.evaluate((card) => {
      const box = card.getBoundingClientRect();
      const style = getComputedStyle(card);
      return { x: box.x, width: box.width, border: style.borderTopWidth, topCorner: style.borderTopLeftRadius };
    });
    if (width <= 576) {
      assert(Math.abs(hero.x) <= 1 && Math.abs(hero.width - width) <= 1, 'Mobile hero reaches both viewport edges');
      assert.equal(hero.border, '0px', 'Mobile hero has no card border');
      assert.equal(hero.topCorner, '0px', 'Mobile hero has square top corners');
      assert.equal(await page.locator('.header').evaluate((header) => getComputedStyle(header).backdropFilter), 'none', 'Moving mobile header has no backdrop filter');
      assert.equal(await page.locator('.search-bar input').evaluate((input) => getComputedStyle(input).backdropFilter), 'none', 'Search field does not add a second blur layer');
      const forecast = await page.locator('.forecast').evaluate((card) => {
        const box = card.getBoundingClientRect();
        return { x: box.x, width: box.width, bottomCorner: getComputedStyle(card).borderBottomLeftRadius };
      });
      assert(Math.abs(forecast.x) <= 1 && Math.abs(forecast.width - width) <= 1, 'Mobile forecast reaches both viewport edges');
      assert.equal(forecast.bottomCorner, '0px', 'Mobile forecast ends with flat bottom corners');
    } else {
      assert.notEqual(hero.topCorner, '0px', 'Larger viewports retain the hero card corners');
    }
    await assertTemperatureComparisons(currentCard);
    await assertConditionRow(currentCard);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No horizontal overflow');
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const freshness = await currentCard.locator('.current-freshness').boundingBox();
  const outdoor = await currentCard.locator('.outdoor-window').boundingBox();
  assert(freshness.y + freshness.height < outdoor.y, 'Freshness appears above the outdoor divider');
  await currentCard.locator('.current-condition').getByText('Clear', { exact: true }).waitFor();
  await currentCard.locator('.current-condition img').waitFor();
  assert.equal(await currentCard.locator('.current-condition img').getAttribute('alt'), '', 'Weather icon is decorative beside the condition text');

  const conditionStyle = await currentCard.locator('.current-condition').evaluate(element => ({
    size: getComputedStyle(element).fontSize,
    background: getComputedStyle(element).backgroundColor,
    icon: element.querySelector('img').getBoundingClientRect().width,
  }));
  assert.deepEqual(conditionStyle, { size: '18px', background: 'rgba(0, 0, 0, 0)', icon: 32 }, 'Condition uses plain text beside a 32px icon');

  const passiveHour = page.locator('.hourly-col').nth(1);
  const restingHourFill = await passiveHour.evaluate(element => getComputedStyle(element).backgroundColor);
  await passiveHour.hover();
  assert.equal(await passiveHour.evaluate(element => getComputedStyle(element).backgroundColor), restingHourFill, 'Passive hourly readings have no hover fill');
  assert.equal(await page.locator('.hourly [role="tooltip"], .hourly-col[tabindex]').count(), 0, 'Passive hours have no tooltips or per-item tab stops');
  await page.getByRole('region', { name: 'Hourly forecast', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('.hourly-scroll').scrollLeft > 0, null, { timeout: 3000 });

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

  async function auditDetailLayouts(widths) {
    await page.setViewportSize({ width: widths[0], height: 844 });
    await metrics.getByRole('button', { name: /Precip/ }).click();
    const dialog = page.getByRole('dialog');
    for (let index = 0; index < 10; index++) {
      await dialog.locator('.detail-reading').waitFor();
      for (const width of widths) {
        await page.setViewportSize({ width, height: 844 });
        const layout = await dialog.evaluate((element) => {
          const scroller = element.querySelector('.detail-scroll');
          const card = element.querySelector('.detail-reading');
          const icon = card.querySelector('.detail-reading-icon');
          const style = getComputedStyle(card);
          return {
            overflow: scroller.scrollWidth > scroller.clientWidth,
            padding: parseFloat(style.paddingTop),
            iconInset: icon.getBoundingClientRect().top - card.getBoundingClientRect().top,
            valueSize: parseFloat(getComputedStyle(card.querySelector('.detail-reading-value')).fontSize),
            metric: card.dataset.metric,
            columns: getComputedStyle(element.querySelector('.metric-detail-layout')).gridTemplateColumns.split(' ').length,
            sectionsStack: [...element.querySelector('.metric-detail-sections').children].every((section, index, sections) => index === 0 || section.getBoundingClientRect().top >= sections[index - 1].getBoundingClientRect().bottom),
            titleInHero: Boolean(card.querySelector('.detail-reading-heading h2[id]')),
            titleInToolbar: Boolean(element.querySelector(':scope > header h2')),
            readingBelowHeader: card.querySelector('.detail-reading-content').getBoundingClientRect().top > card.querySelector('.detail-reading-heading').getBoundingClientRect().bottom,
          };
        });
        assert(!layout.overflow, `Detail ${index} fits at ${width}px`);
        assert(layout.padding >= 20 && layout.padding <= 32, 'Detail cards use shared comfortable insets');
        assert(Math.abs(layout.iconInset - layout.padding - 1) <= 1, 'Detail icon shares the top inset');
        assert(layout.valueSize >= (layout.metric === 'moon' ? 24 : 40), 'Numbers use display sizing; Moon phase names use the heading scale');
        assert(layout.sectionsStack && layout.columns === (width >= 960 ? 2 : 1), 'Details use an overview column and a continuous content stack on desktop');
        assert(layout.titleInHero && !layout.titleInToolbar && layout.readingBelowHeader, 'Metric titles share the icon row inside the hero, above the readings');
        if (layout.metric === 'moon' && width === 1440) {
          await dialog.locator('.detail-scroll').evaluate(scroller => { scroller.scrollTop = 320; });
          const overview = await dialog.locator('.metric-detail-overview').boundingBox();
          const viewport = await dialog.locator('.detail-scroll').boundingBox();
          assert(overview.y >= viewport.y && overview.y <= viewport.y + 10, 'Desktop overview stays visible while the Moon content scrolls');
          await page.screenshot({ path: '/tmp/nimbus-1.8-moon-desktop.png' });
          await dialog.locator('.detail-scroll').evaluate(scroller => { scroller.scrollTop = 0; });
        }

      }
      if (index < 9) await dialog.getByRole('button', { name: /^Next detail:/ }).click();
    }
    await page.keyboard.press('Escape');
  }
  await auditDetailLayouts([320, 768, 1440]);
  await page.setViewportSize({ width: 768, height: 844 });

  // Record real DOM updates to verify changed refreshes animate and reduced motion snaps.
  await page.locator('.dashboard-scroll').evaluate((element) => element.scrollTo(0, 0));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => {
    window.temperatureSamples = [];
    new MutationObserver(() => window.temperatureSamples.push(Number(document.querySelector('.current-temp-value').textContent)))
      .observe(document.querySelector('.current-temp-value'), { childList: true, characterData: true, subtree: true });
  });
  servedCurrent = { ...current, temp: { c: 24, f: 75 } };
  await page.getByRole('button', { name: 'Refresh weather', exact: true }).click();
  await currentCard.getByRole('img', { name: '24 degrees Celsius', exact: true }).waitFor();
  await page.waitForFunction(() => document.querySelector('.current-temp-value').textContent === '24');
  const samples = await page.evaluate(() => window.temperatureSamples);
  assert(samples.some((value) => value > 14 && value < 24), 'Changed refreshes pass through intermediate temperatures');
  assert(samples.every((value) => value >= 14 && value <= 24), 'Temperature does not overshoot');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => { window.temperatureSamples = []; });
  servedCurrent = { ...current, temp: { c: -4, f: 25 } };
  await page.getByRole('button', { name: 'Refresh weather', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.current-temp-value').textContent === '-4');
  assert((await page.evaluate(() => window.temperatureSamples)).every((value) => value === -4), 'Reduced motion skips intermediate values');

  await page.setViewportSize({ width: 1440, height: 900 });
  assert((await metrics.boundingBox()).x > (await currentCard.boundingBox()).x, 'Metrics sit beside Current weather');
  const response = await page.request.get(`${origin}/manifest.webmanifest`);
  assert.equal((await response.json()).theme_color, '#050508');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('dialog', { name: 'Settings', exact: true }).getByText(`v${version}`, { exact: true }).waitFor();
  assert.equal(await page.locator('.settings-section > h3').count(), 0, 'Settings headings are inside the cards rather than separate rows');
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const settings = await page.getByRole('dialog', { name: 'Settings', exact: true }).evaluate((dialog) => ({
      fits: dialog.querySelector('.detail-scroll').scrollWidth <= dialog.clientWidth,
      cards: [...dialog.querySelectorAll('.settings-card')].map(card => ({
        radius: getComputedStyle(card).borderRadius,
        sharedRadius: getComputedStyle(dialog.querySelector('.settings-card')).getPropertyValue('--detail-card-radius'),
        padding: parseFloat(getComputedStyle(card).paddingTop),
      })),
      targets: [...dialog.querySelectorAll('.segmented-option')].every(button => button.getBoundingClientRect().height >= 44),
    }));
    assert(settings.fits && settings.targets, 'Settings fits and preserves touch targets');
    assert(settings.cards.every(card => card.padding >= 20), 'Settings groups use shared card insets');
    assert.equal(new Set(settings.cards.map(card => card.radius)).size, 1, 'Settings groups share their resting corners');
  }
  await page.getByRole('button', { name: 'Light', exact: true }).click();
  await page.waitForFunction(() => [...document.querySelectorAll('meta[name="theme-color"]')]
    .every((meta) => meta.content === '#eef1f8'));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.evaluate(() => { window.temperatureSamples = []; });
  await page.getByRole('button', { name: '°F', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.current-temp-value').textContent === '25');
  assert((await page.evaluate(() => window.temperatureSamples)).every((value) => value === 25), 'Unit conversions bypass interpolation');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Close settings', exact: true }).click();
  await auditDetailLayouts([405]);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('.dashboard-scroll').evaluate(element => element.scrollTo(0, 0));
  await page.getByRole('button', { name: 'Share weather', exact: true }).click();
  const share = page.getByRole('dialog', { name: 'Share weather', exact: true });
  const preview = share.getByRole('img', { name: 'Weather card for Kolkata', exact: true });
  await preview.waitFor();
  assert.equal(await preview.evaluate(image => `${image.naturalWidth}x${image.naturalHeight}`), '1080x1920', 'Share export retains portrait dimensions');
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const layout = await share.evaluate(dialog => ({
      fits: dialog.querySelector('.detail-scroll').scrollWidth <= dialog.clientWidth,
      controls: getComputedStyle(dialog.querySelector('.share-controls')).borderRadius,
      preview: getComputedStyle(dialog.querySelector('.share-preview')).borderRadius,
    }));
    assert(layout.fits, 'Share layout fits at each viewport');
    assert.equal(layout.controls, layout.preview, 'Share preview and controls use the same card curve');
  }
  assert.match(await share.getByRole('textbox', { name: 'City link', exact: true }).inputValue(), /lat=22\.57&lon=88\.36/);
  await share.getByRole('link', { name: 'Save image', exact: true }).waitFor();
  await share.getByRole('button', { name: 'Close share', exact: true }).click();

  daily[0].hour[1].chance_of_rain = 60;
  daily[0].hour[1].precip_mm = 1.2;
  await Promise.all([
    page.waitForResponse(response => response.url().includes('/api/weather')),
    page.getByRole('button', { name: 'Refresh weather', exact: true }).click(),
  ]);
  await metrics.getByRole('button', { name: /Precip/ }).click();
  const precipitation = page.getByRole('dialog', { name: 'Precipitation', exact: true });
  await precipitation.getByRole('region', { name: 'Hourly precipitation and probability', exact: true }).waitFor({ timeout: 3000 });
  assert.equal(await precipitation.locator('[role="tooltip"]').count(), 0, 'Passive precipitation graph has no hover tooltip');
  await precipitation.getByText('Hourly readings', { exact: true }).click();
  await precipitation.getByRole('cell', { name: '1.2 mm', exact: true }).waitFor({ timeout: 3000 });
  await page.keyboard.press('Escape');

  servedCurrent = {
    ...current,
    air_quality: { epa_index: 5 },
    pressure_mb: 1085.25,
    visibility_km: 142.02,
    dewpoint: { c: -26.2, f: -15.2 },
    wind: { ...current.wind, speed_kph: 129.6 },
  };
  await currentCard.getByRole('button', { name: 'Refresh weather', exact: true }).click();
  await metrics.getByRole('button', { name: '5, EPA category, Very Unhealthy', exact: true }).waitFor();
  for (const width of [320, 390, 405]) {
    await page.setViewportSize({ width, height: 844 });
    await assertMetricRows();
  }
  assert.equal(await metrics.getByText('Very Unhealthy', { exact: true }).count(), 0, 'Severity does not add a third visible text row');

  // Focus events do not fetch fresh data; stale foreground data refreshes once.
  await page.bringToFront();
  const freshRequests = weatherRequests;
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  assert.equal(weatherRequests, freshRequests, 'Focusing fresh weather does not call the API');
  await page.clock.setFixedTime(new Date('2026-12-15T19:05:00Z'));
  await Promise.all([
    page.waitForResponse(response => response.url().includes('/api/weather')),
    page.evaluate(() => window.dispatchEvent(new Event('focus'))),
  ]);
  await page.waitForFunction(() => Object.values(JSON.parse(localStorage.getItem('weatherCache'))).some(entry => entry.ts >= Date.parse('2026-12-15T19:05:00Z')));
  assert.equal(weatherRequests, freshRequests + 1, 'Stale foreground weather makes one automatic request');
  await page.evaluate(() => {
    for (let index = 0; index < 5; index++) window.dispatchEvent(new Event('focus'));
  });
  assert.equal(weatherRequests, freshRequests + 1, 'Repeated focus events reuse the refreshed cache');

  // A failed manual request must also throttle automatic retries.
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.clock.setFixedTime(new Date('2026-12-15T19:21:00Z'));
  weatherFailure = true;
  await Promise.all([
    page.waitForResponse(response => response.status() === 429),
    currentCard.getByRole('button', { name: 'Refresh weather', exact: true }).click(),
  ]);
  await page.waitForFunction(() => !document.querySelector('.current-refresh').disabled);
  const failedRequests = weatherRequests;
  await page.clock.setFixedTime(new Date('2026-12-15T19:22:00Z'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.waitForTimeout(100);
  assert.equal(weatherRequests, failedRequests, 'Manual failure preserves Retry-After for automatic focus checks');
  weatherFailure = false;
  await page.clock.setFixedTime(new Date('2026-12-15T19:24:00Z'));
  await Promise.all([
    page.waitForResponse(response => response.url().includes('/api/weather') && response.ok()),
    page.evaluate(() => window.dispatchEvent(new Event('focus'))),
  ]);
  await page.waitForFunction(() => !document.querySelector('.current-refresh').disabled);
  assert.equal(weatherRequests, failedRequests + 1, 'Automatic retry resumes once after the server cooldown');

  // Saving a searched city exposes the drawer and its circular dismissal control.
  await page.getByRole('combobox', { name: 'Search for a city' }).fill('Kolkata');
  await page.getByRole('combobox', { name: 'Search for a city' }).press('Enter');
  await page.getByRole('button', { name: 'Saved cities', exact: true }).click();
  const closeSaved = page.getByRole('button', { name: 'Close saved cities', exact: true });
  const closeShape = await closeSaved.evaluate(button => ({
    width: button.getBoundingClientRect().width,
    height: button.getBoundingClientRect().height,
    radius: getComputedStyle(button).borderRadius,
  }));
  assert.equal(closeShape.width, closeShape.height, 'Saved cities close control is square in layout');
  assert(closeShape.width >= 44 && closeShape.radius === '50%', 'Saved cities close control is a circular 44px target');
  await closeSaved.click();
  const cityActions = currentCard.locator('.current-location-actions');
  const refreshPlacement = await cityActions.getByRole('button', { name: 'Refresh weather', exact: true }).boundingBox();
  const savedPlacement = await cityActions.getByRole('button', { name: 'Saved cities', exact: true }).boundingBox();
  assert(refreshPlacement.x + refreshPlacement.width <= savedPlacement.x && Math.abs(refreshPlacement.y - savedPlacement.y) < 1, 'Desktop refresh is immediately before Saved cities in the same row');


  for (const text of ['Partly cloudy', 'Moderate or heavy thunderstorm with rain']) {
    servedCurrent = { ...servedCurrent, condition: { id: 1003, text } };
    await currentCard.getByRole('button', { name: 'Refresh weather', exact: true }).click();
    await currentCard.locator('.current-condition').getByText(text, { exact: true }).waitFor();
    for (const width of [320, 437]) {
      await page.setViewportSize({ width, height: 844 });
      await assertConditionRow(currentCard);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
  }



});

test('saved city selection and labels survive reloads on phones', { timeout: 15000 }, async (t) => {
  const app = express();
  app.get('/api/providers', (req, res) => res.json([
    { id: provider, label: 'Open-Meteo', available: true },
    { id: 'weatherapi', label: 'WeatherAPI.com', available: true },
  ]));
  app.get('/api/weather', (req, res) => {
    const switched = req.query.provider === 'weatherapi';
    const london = req.query.city === 'London' || req.query.city === '51.51,-0.13';
    const place = london
      ? { ...location, name: 'London', region: 'England', country: 'United Kingdom of Great Britain and Northern Ireland', lat: 51.51, lon: -0.13 }
      : { ...location, name: switched ? 'Khidirpur' : location.name };
    res.json({
      provider: switched ? 'weatherapi' : provider,
      location: place,
      current: london
        ? { ...current, condition: { id: 1009, text: 'Overcast' } }
        : current,
      daily, alerts: [],
    });
  });
  const origin = await serveBuild(app, t);
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    reducedMotion: 'reduce', serviceWorkers: 'block',
  });
  await page.clock.setFixedTime(new Date('2026-12-15T18:49:00Z'));
  await page.addInitScript(() => {
    if (!localStorage.getItem('weatherProvider')) localStorage.setItem('weatherProvider', 'open-meteo');
  });
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
  await page.route('https://geocoding-api.open-meteo.com/**', (route) => route.abort());
  await page.goto(origin);
  const search = page.getByRole('combobox', { name: 'Search for a city' });
  await search.fill('Kolkata');
  await search.press('Enter');
  const currentCard = page.locator('.current-weather');
  await currentCard.getByRole('heading', { name: 'Kolkata', exact: true }).waitFor();

  await page.getByRole('button', { name: 'More actions', exact: true }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const weatherApi = page.getByRole('button', { name: 'WeatherAPI.com', exact: true });
  await weatherApi.click();
  await page.waitForFunction(() => {
    const cities = JSON.parse(localStorage.getItem('savedCities'));
    return cities[0]?.key.startsWith('khidirpur|');
  });
  await page.getByRole('button', { name: 'Close settings', exact: true }).click();
  await currentCard.getByText(/Updated.*WeatherAPI\.com/).waitFor();
  await currentCard.getByRole('heading', { name: 'Kolkata', exact: true }).waitFor();
  await page.getByRole('button', { name: 'Saved cities', exact: true }).click();
  await page.getByRole('button', { name: /^Kolkata\b/ }).click();
  await currentCard.getByRole('heading', { name: 'Kolkata', exact: true }).waitFor();

  await page.goto(origin);
  await currentCard.getByText(/Updated.*WeatherAPI\.com/).waitFor();
  await currentCard.getByRole('heading', { name: 'Kolkata', exact: true }).waitFor();
  await currentCard.getByText('West Bengal, India', { exact: true }).waitFor();

  await search.fill('London');
  await search.press('Enter');
  await currentCard.getByRole('heading', { name: 'London', exact: true }).waitFor();
  await currentCard.getByText('United Kingdom', { exact: true }).waitFor();
  await currentCard.locator('.current-condition').getByText('Overcast', { exact: true }).waitFor();
  await page.setViewportSize({ width: 393, height: 852 });
  await assertTemperatureComparisons(currentCard);
  await page.setViewportSize({ width: 412, height: 915 });
  await assertConditionRow(currentCard);
  for (const width of [320, 437, 521]) {
    await page.setViewportSize({ width, height: 852 });
    await assertConditionRow(currentCard);
    const layout = await currentCard.locator('.current-location-details').evaluate(row => {
      const region = row.querySelector('.current-region');
      const meta = row.querySelector('.current-meta').getBoundingClientRect();
      const scroll = row.closest('.dashboard-scroll');
      return {
        fits: region.scrollWidth === region.clientWidth && meta.right <= row.getBoundingClientRect().right + 1,
        sameRow: Math.abs(region.getBoundingClientRect().top - meta.top) < 5,
        overflow: scroll.scrollWidth - scroll.clientWidth,
      };
    });
    assert.deepEqual(layout, { fits: true, sameRow: true, overflow: 0 }, `London at ${width}px`);
  }

  const openSavedCities = () => page.getByRole('button', { name: 'Saved cities', exact: true }).click();
  const cityHeading = name => currentCard.getByRole('heading', { name, exact: true });
  await openSavedCities();
  await page.getByRole('button', { name: /^Kolkata\b/ }).click();
  await cityHeading('Kolkata').waitFor();
  await openSavedCities();
  await page.getByRole('button', { name: /^London\b/ }).click();
  await cityHeading('London').waitFor();

  // Browser pull to refresh reloads the document. Check both startup paths.
  await page.reload();
  await cityHeading('London').waitFor();
  await page.evaluate(() => localStorage.removeItem('weatherCache'));
  await page.reload();
  await cityHeading('London').waitFor();

  await page.goto(`${origin}/?lat=22.57&lon=88.36`);
  await cityHeading('Kolkata').waitFor();
  await page.goto(origin);
  await cityHeading('London').waitFor();
});
