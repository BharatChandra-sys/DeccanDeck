import express from 'express';
import mongoose from 'mongoose';
import pino from 'pino';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { app } from '../src/app.js';
import { parseEnv } from '../src/config/env.js';
import { loggerOptions } from '../src/config/logger.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { requestContext } from '../src/middleware/requestContext.js';
import { startTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';

function appThatThrows(error) {
  const testApp = express();
  testApp.use(requestContext);
  testApp.get('/', () => {
    throw error;
  });
  testApp.use(errorHandler);
  return testApp;
}

describe('without a database', () => {
  it('is live but not ready', async () => {
    expect((await request(app).get('/health/live')).status).toBe(200);

    const ready = await request(app).get('/health/ready');
    expect(ready.status).toBe(503);
    expect(ready.body.error.code).toBe('NOT_READY');
  });

  it('rejects API requests with 503', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('DATABASE_UNAVAILABLE');
  });
});

describe('with a database', () => {
  beforeAll(startTestDatabase);

  afterAll(stopTestDatabase);

  it('is ready', async () => {
    const res = await request(app).get('/health/ready');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { status: 'ready' } });
  });

  it('rolls back every write when a transaction fails', async () => {
    const items = mongoose.connection.collection('rollback_check');
    await items.insertOne({ name: 'before' });

    await expect(
      mongoose.connection.transaction(async (session) => {
        await items.insertOne({ name: 'inside' }, { session });
        throw new Error('forced failure');
      }),
    ).rejects.toThrow('forced failure');

    expect(await items.countDocuments()).toBe(1);
  });
});

describe('requests and errors', () => {
  it('returns a consistent 404 carrying the request ID', async () => {
    const res = await request(app).get('/nope').set('X-Request-Id', 'forged');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
    expect(res.body.error.requestId).toMatch(/^req_/);
    expect(res.headers['x-request-id']).toBe(res.body.error.requestId);
  });

  it('rejects malformed JSON and oversized bodies', async () => {
    const malformed = await request(app)
      .post('/api/x')
      .set('Content-Type', 'application/json')
      .send('{bad');
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe('INVALID_JSON');

    const large = await request(app)
      .post('/api/x')
      .send({ text: 'a'.repeat(101 * 1024) });
    expect(large.status).toBe(413);
  });

  it('never leaks details of unexpected errors', async () => {
    const secret = 'mongodb://user:hunter2@host';
    const res = await request(appThatThrows(new Error(secret))).get('/');
    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(res.text).not.toContain('hunter2');
    expect(res.text).not.toContain('stack');
  });

  it('maps validation, duplicate-key and connection errors', async () => {
    const zodError = z.object({ title: z.string() }).safeParse({}).error;
    const invalid = await request(appThatThrows(zodError)).get('/');
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.details[0].field).toBe('title');

    const duplicate = Object.assign(new Error('E11000'), { code: 11000 });
    expect((await request(appThatThrows(duplicate)).get('/')).status).toBe(409);

    const network = Object.assign(new Error('down'), { name: 'MongoNetworkError' });
    expect((await request(appThatThrows(network)).get('/')).status).toBe(503);
  });

  it('allows only the configured origin and sets security headers', async () => {
    const res = await request(app).get('/health/live').set('Origin', 'http://evil.example');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});

describe('configuration and logging', () => {
  it('rejects invalid configuration without printing the value', () => {
    const source = {
      MONGODB_URI: 'mongodb://127.0.0.1/x',
      JWT_SECRET: 'tooshort',
      CLIENT_URL: 'http://localhost:5173',
    };
    expect(() => parseEnv(source)).toThrow(/JWT_SECRET/);
    expect(() => parseEnv(source)).not.toThrow(/tooshort/);
  });

  it('redacts sensitive fields', () => {
    let output = '';
    const testLogger = pino(
      { ...loggerOptions, level: 'info' },
      { write: (line) => (output += line) },
    );
    testLogger.info({ password: 'hunter2', user: { passwordHash: 'hunter2' } });
    expect(output).toContain('[REDACTED]');
    expect(output).not.toContain('hunter2');
  });
});
