import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import express from 'express';
import request from 'supertest';
import router from './weather.js';
import weatherFunction from '../../netlify/functions/weather.js';
import providersFunction from '../../netlify/functions/providers.js';
import { liveProviders, stubProviderFetch } from '../test/provider-fetch.js';

beforeEach(() => {
  if (!liveProviders) stubProviderFetch();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function makeApp() {
  const app = express();
  app.use(router);
  return app;
}

describe('GET /api/weather', () => {
  it('returns 400 when city is missing', async () => {
    const res = await request(makeApp()).get('/api/weather');
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
  });

  it('returns the neutral schema for ?provider=open-meteo', async () => {
    const res = await request(makeApp()).get('/api/weather?city=London&provider=open-meteo');
    expect(res.status).toBe(200);
    expect(typeof res.body.current.temp.c).toBe('number');
    expect(res.body.daily.length).toBeGreaterThanOrEqual(3);
    expect(Array.isArray(res.body.alerts)).toBe(true);
  });

  it('defaults to the keyless provider when none is given', async () => {
    const res = await request(makeApp()).get('/api/weather?city=London');
    expect(res.status).toBe(200);
    expect(res.body.daily.length).toBeGreaterThanOrEqual(3);
  });

  it('rejects an unknown provider with 400', async () => {
    const res = await request(makeApp()).get('/api/weather?city=London&provider=bogus');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/unknown/i);
  });

  it('rejects a key-required provider that is unconfigured', async () => {
    vi.stubEnv('WEATHERAPI_KEY', '');
    vi.stubEnv('WEATHER_API_KEY', '');
    const res = await request(makeApp()).get('/api/weather?city=London&provider=weatherapi');
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/not configured|key/i);
  });

  it.each(['city=%20', 'city=London&city=Paris', 'city=London&provider=open-meteo&provider=weatherapi'])(
    'rejects missing or ambiguous query values (%s)',
    async (query) => {
      const res = await request(makeApp()).get(`/api/weather?${query}`);
      expect(res.status).toBe(400);
      expect(res.body.error).toBeTruthy();
    }
  );

  it('returns the same validation response from Express and Netlify', async () => {
    const express = await request(makeApp()).get('/api/weather?city=London&city=Paris');
    const netlify = await weatherFunction.handler({ multiValueQueryStringParameters: { city: ['London', 'Paris'] } });

    expect(netlify.statusCode).toBe(express.status);
    expect(netlify.headers['Content-Type']).toMatch(/application\/json/);
    expect(JSON.parse(netlify.body)).toEqual(express.body);
  });

  it('returns the same public capabilities from Express and Netlify', async () => {
    const express = await request(makeApp()).get('/api/providers');
    const netlify = await providersFunction.handler();

    expect(netlify.statusCode).toBe(express.status);
    expect(netlify.headers['Content-Type']).toMatch(/application\/json/);
    expect(JSON.parse(netlify.body)).toEqual(express.body);
  });

  it.skipIf(liveProviders)('returns a provider timeout as a JSON 504', async () => {
    vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(AbortSignal.abort());
    vi.stubGlobal('fetch', vi.fn(async (_, { signal }) => signal.throwIfAborted()));
    try {
      const res = await request(makeApp()).get('/api/weather?city=London');
      expect(res.status).toBe(504);
      expect(res.body.error).toBe('Weather provider timed out');
    } finally {
      vi.restoreAllMocks();
    }
  });
});
