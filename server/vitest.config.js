import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    hookTimeout: 300000,
    testTimeout: 15000,
    env: {
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      MONGODB_URI: 'mongodb://127.0.0.1:1/unused',
      JWT_SECRET: 'test-only-secret-that-is-long-enough-0123456789',
      CLIENT_URL: 'http://localhost:5173',
    },
  },
});
