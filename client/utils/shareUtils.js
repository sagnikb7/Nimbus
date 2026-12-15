const PUBLIC_ORIGIN = 'https://nimbus-weather-2026.netlify.app';
const DECIMAL = /^-?(?:\d+(?:\.\d+)?|\.\d+)$/;

function coordinates(lat, lon) {
  if (![lat, lon].every((value) => DECIMAL.test(String(value)))) return null;
  const pair = [Number(lat), Number(lon)];
  return Math.abs(pair[0]) <= 90 && Math.abs(pair[1]) <= 180 ? pair : null;
}

function publicOrigin(value) {
  try {
    const url = new URL(value);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol === 'https:' && !local && !url.username && !url.password) return url.origin;
  } catch {
    return null;
  }
  return null;
}

export function buildCityShareUrl(location, {
  configured = import.meta.env.VITE_PUBLIC_URL,
  origin = globalThis.location?.origin,
} = {}) {
  const url = new URL(publicOrigin(configured) ?? publicOrigin(origin) ?? PUBLIC_ORIGIN);
  const pair = coordinates(location.lat, location.lon);
  if (!pair) return null;
  // Share a weather location at roughly one-kilometer precision, not the source GPS reading.
  url.searchParams.set('lat', pair[0].toFixed(2));
  url.searchParams.set('lon', pair[1].toFixed(2));
  return url;
}

export function getSharedCityQuery(search) {
  const params = new URLSearchParams(search);
  if (params.getAll('lat').length !== 1 || params.getAll('lon').length !== 1) return null;
  return coordinates(params.get('lat'), params.get('lon'))?.join(',') ?? null;
}

async function drawPosterIcon(canvas, source, bounds) {
  // Give the bundled viewBox-only SVG an intrinsic size before drawing it.
  const response = await fetch(source);
  if (!response.ok) throw new Error('Weather icon unavailable');
  const svg = new DOMParser().parseFromString(await response.text(), 'image/svg+xml').documentElement;
  svg.setAttribute('width', bounds.width);
  svg.setAttribute('height', bounds.height);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
  try {
    const icon = new Image();
    icon.src = url;
    await icon.decode();
    const context = canvas.getContext('2d');
    context.resetTransform();
    context.drawImage(icon, bounds.left, bounds.top, bounds.width, bounds.height);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function captureShareCard(element) {
  await Promise.all([document.fonts?.ready, ...Array.from(element.querySelectorAll('img'), (img) => img.decode())]);
  const html2canvas = (await import('html2canvas')).default;
  const scale = 2;
  const icon = element.querySelector('.share-poster-reading img');
  const posterBounds = element.getBoundingClientRect();
  const iconBounds = icon.getBoundingClientRect();
  const canvas = await html2canvas(element, {
    scale,
    logging: false,
    windowWidth: 540,
    windowHeight: 960,
    onclone: (document) => {
      document.querySelector('.share-poster-reading img').style.visibility = 'hidden';
    },
  });
  await drawPosterIcon(canvas, icon.currentSrc, {
    left: (iconBounds.left - posterBounds.left) * scale,
    top: (iconBounds.top - posterBounds.top) * scale,
    width: iconBounds.width * scale,
    height: iconBounds.height * scale,
  });
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('Image export failed')), 'image/png');
  });
}
