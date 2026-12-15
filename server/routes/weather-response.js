const { getAdapter, resolveKey, listProviders, DEFAULT_PROVIDER } = require('../adapters');

const badRequest = (error) => ({ status: 400, body: { error } });

async function getWeatherResponse(query = {}) {
  const city = typeof query.city === 'string' ? query.city.trim() : '';
  if (!city) return badRequest('City query parameter is required and must be a single value');

  const provider = query.provider ?? DEFAULT_PROVIDER;
  if (typeof provider !== 'string') {
    return badRequest('Provider query parameter must be a single value');
  }

  let adapter;
  try {
    adapter = getAdapter(provider || DEFAULT_PROVIDER);
  } catch {
    return badRequest('Unknown weather provider');
  }

  const { id, keyRequired } = adapter.meta;
  const apiKey = resolveKey(id);
  if (keyRequired && !apiKey) {
    return badRequest(`Weather provider "${id}" is not configured (missing API key)`);
  }

  try {
    const data = await adapter.fetchWeather(city, { apiKey });
    return { status: 200, body: { ...data, provider: id } };
  } catch (error) {
    const status = error.status;
    if (Number.isInteger(status) && status >= 400 && status <= 599) {
      return { status, body: { error: error.message } };
    }
    return { status: 502, body: { error: 'Failed to fetch weather data' } };
  }
}

module.exports = { getWeatherResponse, listProviders };
