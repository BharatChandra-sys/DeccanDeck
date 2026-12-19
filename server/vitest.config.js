import { generateKeyPairSync } from 'node:crypto';
import { defineConfig } from 'vitest/config';

const { privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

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
      GITHUB_APP_SLUG: 'deccandeck-test',
      GITHUB_APP_CLIENT_ID: 'test-client',
      GITHUB_APP_CLIENT_SECRET: 'test-client-secret',
      GITHUB_APP_PRIVATE_KEY: Buffer.from(privateKey).toString('base64'),
    },
  },
});
