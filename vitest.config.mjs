import { defineConfig } from 'vitest/config';
import dotenv from 'dotenv';

// Only live mode loads real provider credentials. The default tests stub fetch.
if (process.env.NIMBUS_LIVE_TESTS === '1') dotenv.config();

export default defineConfig({
  test: {
    environment: 'node',
    include: ['server/**/*.test.js', 'client/**/*.test.js'],
    testTimeout: 20000,
    hookTimeout: 20000,
    env: {
      WEATHERAPI_KEY: process.env.NIMBUS_LIVE_TESTS === '1' ? process.env.WEATHERAPI_KEY ?? '' : '',
      WEATHER_API_KEY: process.env.NIMBUS_LIVE_TESTS === '1' ? process.env.WEATHER_API_KEY ?? '' : '',
    },
  },
});
