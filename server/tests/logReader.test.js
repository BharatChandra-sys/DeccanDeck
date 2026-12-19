import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { logger } from '../src/config/logger.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { requestContext } from '../src/middleware/requestContext.js';
import { describeEntry, readLogs } from '../src/utils/logReader.js';

const at = (second) => `2026-12-19T10:00:0${second}.000Z`;
const ENTRIES = [
  { level: 30, time: at(1), requestId: 'req_a', userId: 'u1', method: 'GET', path: '/api/me', status: 200, durationMs: 12 },
  { level: 40, time: at(2), requestId: 'req_b', userId: 'u2', method: 'POST', path: '/api/projects', status: 400, durationMs: 5, errorCode: 'VALIDATION_ERROR', invalidFields: ['name'] },
  { level: 50, time: at(3), requestId: 'req_c', err: { stack: 'Error: boom\n    at here' }, msg: 'Request error' },
  { level: 40, time: at(4), requestId: 'req_c', method: 'GET', path: '/api/issues', status: 200, durationMs: 1500, isSlow: true },
];

describe('reading log files', () => {
  let directory;
  let file;

  beforeAll(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'deccandeck-reader-'));
    file = path.join(directory, 'saved.log');
    const [first, ...rest] = ENTRIES.map((entry) => JSON.stringify(entry));
    const lines = ['==> Deploying...', `Dec 19 10:00 ${first}`, ...rest, '{"level":50,"cut'];
    await writeFile(file, lines.join('\n'));
  });
  afterAll(() => rm(directory, { recursive: true, force: true }));

  const times = async (filter) => (await readLogs([file], filter)).map(({ time }) => time);

  it('skips lines that are not ours and keeps the newest', async () => {
    expect(await times()).toEqual([at(1), at(2), at(3), at(4)]);
    expect(await times({ last: 1 })).toEqual([at(4)]);
  });

  it('finds errors, problems, slow requests, one request and one person', async () => {
    expect(await times({ errors: true })).toEqual([at(3)]);
    expect(await times({ problems: true })).toEqual([at(2), at(3), at(4)]);
    expect(await times({ slow: true })).toEqual([at(4)]);
    expect(await times({ request: 'req_c' })).toEqual([at(3), at(4)]);
    expect(await times({ user: 'u2' })).toEqual([at(2)]);
  });

  it('shows each entry in one readable line, with the stack below an error', () => {
    expect(describeEntry(ENTRIES[1])).toBe(
      '2026-12-19 10:00:02  WARN   POST /api/projects 400 5ms  VALIDATION_ERROR  fields: name  user u2  req_b',
    );
    expect(describeEntry(ENTRIES[2])).toContain('\n    Error: boom\n        at here');
  });
});

describe('what is logged about a request', () => {
  afterEach(() => vi.restoreAllMocks());

  async function logged(handler) {
    const warn = vi.spyOn(logger, 'warn').mockReturnValue();
    const testApp = express();
    testApp.use(requestContext);
    testApp.get('/', handler);
    testApp.use(errorHandler);
    await request(testApp).get('/');
    return warn.mock.calls;
  }

  it('names the invalid fields, but never what was typed', async () => {
    const calls = await logged(() => z.object({ age: z.number() }).parse({ age: 'my secret' }));
    expect(calls[0][0]).toMatchObject({ status: 400, invalidFields: ['age'] });
    expect(JSON.stringify(calls)).not.toContain('my secret');
  });

  it('marks a slow request', async () => {
    let now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => (now += 1500));
    const calls = await logged((req, res) => res.json({}));
    expect(calls[0]).toEqual([expect.objectContaining({ isSlow: true, status: 200 }), 'Slow request']);
  });
});
