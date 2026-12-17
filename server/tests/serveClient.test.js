import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { errorHandler, notFoundHandler } from '../src/middleware/errorHandler.js';
import { serveClient } from '../src/middleware/serveClient.js';

const app = express();
let directory;

beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'deccandesk-'));
  await mkdir(path.join(directory, 'assets'));
  await writeFile(path.join(directory, 'index.html'), '<title>DeccanDesk</title>');
  await writeFile(path.join(directory, 'assets', 'app.js'), 'console.log(1)');
  app.use(serveClient(directory), notFoundHandler, errorHandler);
});

afterAll(() => rm(directory, { recursive: true }));

it('serves the app for page addresses and caches its assets', async () => {
  const page = await request(app).get('/projects/123/issues');
  expect(page.status).toBe(200);
  expect(page.text).toContain('DeccanDesk');
  expect((await request(app).get('/assets/app.js')).headers['cache-control']).toContain('immutable');
});

it('keeps JSON errors for unknown API routes and missing assets', async () => {
  for (const url of ['/api/nope', '/health/nope', '/assets/missing.js']) {
    const res = await request(app).get(url);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  }
});
