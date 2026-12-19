import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dailyLogFile } from '../src/utils/dailyLogFile.js';

let directory;

beforeEach(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'deccandeck-logs-'));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

describe('daily log files', () => {
  it('starts a new file each day and deletes the oldest ones', async () => {
    let time = Date.parse('2026-12-17T10:00:00Z');
    await writeFile(path.join(directory, 'deccandeck-2026-12-01.log'), 'old\n');
    await writeFile(path.join(directory, 'deccandesk-2026-12-02.log'), 'old name\n');
    await writeFile(path.join(directory, 'notes.log'), 'mine\n');
    const log = dailyLogFile({ directory, keepDays: 2, now: () => time });

    log.write('first\n');
    log.write('second\n');
    time += 24 * 60 * 60 * 1000;
    log.write('third\n');

    expect((await readdir(directory)).sort()).toEqual([
      'deccandeck-2026-12-17.log',
      'deccandeck-2026-12-18.log',
      'notes.log',
    ]);
    const read = (day) => readFile(path.join(directory, `deccandeck-${day}.log`), 'utf8');
    expect(await read('2026-12-17')).toBe('first\nsecond\n');
    expect(await read('2026-12-18')).toBe('third\n');
  });

  it('does not stop the server when the folder cannot be used', async () => {
    const warn = vi.spyOn(process.stderr, 'write').mockReturnValue(true);
    const blocked = path.join(directory, 'file');
    await writeFile(blocked, '');
    const log = dailyLogFile({ directory: blocked, keepDays: 2 });
    expect(() => {
      log.write('one\n');
      log.write('two\n');
    }).not.toThrow();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(warn).toHaveBeenCalled();
  });
});
