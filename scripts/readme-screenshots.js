const { once } = require('node:events');
const fs = require('node:fs/promises');
const path = require('node:path');
const express = require('express');
const { chromium } = require('playwright');
const { version } = require('../package.json');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'docs/screenshots');
const source = process.env.NIMBUS_CAPTURE_URL || 'http://127.0.0.1:3033';

async function readData(endpoint) {
  const response = await fetch(new URL(endpoint, source), { signal: AbortSignal.timeout(20_000) });
  if (!response.ok) throw new Error(`Screenshot data request failed (${response.status}). Start pnpm dev or pnpm start first.`);
  return response.json();
}

async function main() {
  // Fetch once, then replay the same real provider response in every capture.
  const [weather, providers] = await Promise.all([
    readData('/api/weather?city=22.57%2C88.36&provider=open-meteo'),
    readData('/api/providers'),
  ]);
  const { location } = weather;
  const clock = new Date(`${location.localtime.replace(' ', 'T').slice(0, 16)}:00+05:30`);
  const app = express();
  app.get('/api/providers', (req, res) => res.json(providers));
  app.get('/api/weather', (req, res) => res.json(weather));
  app.use(express.static(path.join(root, 'dist')));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  try {
    await fs.mkdir(output, { recursive: true });
    browser = await chromium.launch();

    async function dashboard(viewport, mobile) {
      const context = await browser.newContext({
        viewport, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1,
        colorScheme: 'dark', reducedMotion: 'reduce', serviceWorkers: 'block',
        locale: 'en-US', timezoneId: 'Asia/Kolkata',
      });
      await context.addInitScript(({ weather, origin }) => {
        if (window.location.origin !== origin) return;
        const location = weather.location;
        const key = [location.name, location.region, location.country].map(value => (value || '').trim().toLowerCase()).join('|');
        const query = '22.57,88.36';
        localStorage.setItem('theme', 'dark');
        localStorage.setItem('tempUnit', 'c');
        localStorage.setItem('weatherProvider', weather.provider);
        localStorage.setItem('weatherCache', JSON.stringify({ [key]: { data: weather, ts: Date.now() } }));
        localStorage.setItem('weatherAlias', JSON.stringify({ [query]: key }));
        localStorage.setItem('savedCities', JSON.stringify([{ key, query, name: location.name, region: location.region, country: location.country, lat: location.lat, lon: location.lon, pinned: true }]));
      }, { weather, origin });
      const page = await context.newPage();
      await page.clock.setFixedTime(clock);
      await page.goto(`${origin}/?lat=22.57&lon=88.36`);
      await page.getByRole('heading', { name: location.name, exact: true }).waitFor();
      await page.evaluate(async () => {
        await Promise.all([document.fonts.load('300 160px Sora'), document.fonts.load('500 18px Sora'), document.fonts.load('400 14px Manrope')]);
        if (!document.fonts.check('500 18px Sora') || !document.fonts.check('400 14px Manrope')) throw new Error('Screenshot fonts did not load.');
      });
      return { page, context };
    }

    async function capture(page, name) {
      await page.mouse.click(4, 4);
      await page.screenshot({ path: path.join(output, `${name}.png`), animations: 'disabled' });
    }

    const mobile = await dashboard({ width: 390, height: 844 }, true);
    await capture(mobile.page, 'mobile-dashboard');
    await mobile.page.getByRole('button', { name: /Precip/ }).click();
    await mobile.page.getByRole('dialog', { name: 'Precipitation', exact: true }).waitFor();
    await capture(mobile.page, 'mobile-precipitation');
    await mobile.page.getByRole('button', { name: 'Close precipitation details', exact: true }).click();
    await mobile.page.locator('.dashboard-scroll').evaluate(element => element.scrollTo(0, 0));
    await mobile.page.getByRole('button', { name: 'More actions', exact: true }).click();
    await mobile.page.getByRole('button', { name: 'Settings', exact: true }).click();
    await mobile.page.getByRole('dialog', { name: 'Settings', exact: true }).getByText(`v${version}`, { exact: true }).waitFor();
    await capture(mobile.page, 'mobile-settings');
    await mobile.context.close();

    const desktop = await dashboard({ width: 1440, height: 900 }, false);
    await capture(desktop.page, 'desktop-dashboard');
    await desktop.page.getByRole('button', { name: /Moon/ }).click();
    await desktop.page.getByRole('dialog', { name: 'Moon phases', exact: true }).waitFor();
    await capture(desktop.page, 'desktop-moon');
    await desktop.context.close();

    // Browser-rendered gallery of the unmodified app screenshots.
    const images = await Promise.all(['mobile-dashboard', 'mobile-precipitation', 'mobile-settings'].map(async name => (await fs.readFile(path.join(output, `${name}.png`))).toString('base64')));
    const gallery = await browser.newPage({ viewport: { width: 1282, height: 944 }, deviceScaleFactor: 1 });
    await gallery.setContent(`<style>body{margin:0;padding:32px;background:#080a10;color:#c8ceda;font:500 14px/20px system-ui}main{display:grid;grid-template-columns:repeat(3,390px);gap:24px}figure{margin:0}img{display:block;width:390px;height:844px;border-radius:28px;outline:1px solid #29303c}figcaption{text-align:center;margin-top:16px}</style><main>${images.map((image, index) => `<figure><img src="data:image/png;base64,${image}" alt="Nimbus app screenshot"><figcaption>${['Current weather', 'Precipitation details', 'Settings'][index]}</figcaption></figure>`).join('')}</main>`);
    await gallery.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
    await gallery.screenshot({ path: path.join(output, 'mobile-preview.png') });
    console.log(`Updated v${version} README screenshots from ${weather.provider} weather for ${location.name}.`);
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
