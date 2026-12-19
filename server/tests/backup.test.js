import { mkdtemp, readdir, readFile, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Issue } from '../src/models/Issue.js';
import { Project } from '../src/models/Project.js';
import { User } from '../src/models/User.js';
import { backupIfDue } from '../src/services/backupSchedule.js';
import {
  checkBackup,
  createBackup,
  listBackups,
  restoreBackup,
} from '../src/services/backupService.js';
import { startTestDatabase, stopTestDatabase } from './helpers/testDatabase.js';
import { createTestUser } from './helpers/testUsers.js';

const TARGET = 'restore_target';
let directory;

const backup = (options) => createBackup(mongoose.connection, { directory, keep: 7, ...options });
const restore = (file, target = TARGET) =>
  restoreBackup(mongoose.connection.getClient(), file, target);
const targetDb = () => mongoose.connection.getClient().db(TARGET);

beforeAll(startTestDatabase);
afterAll(stopTestDatabase);

beforeEach(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'deccandeck-backup-'));
  await Promise.all([User, Project, Issue].map((model) => model.deleteMany({})));
  await targetDb().dropDatabase();
  const owner = await createTestUser('Owner');
  const project = await owner.post('/projects', { name: 'Shöp 🛒' });
  await owner.post(`/projects/${project.body.data.project.id}/issues`, {
    title: 'Line one',
    description: 'Two\nlines and "quotes"',
    dueDate: '2026-12-24',
  });
});

afterEach(() => rm(directory, { recursive: true, force: true }));

describe('backup and restore', () => {
  it('restores every record exactly, including IDs and dates', async () => {
    const { file, counts } = await backup();
    expect(counts).toMatchObject({ users: 1, projects: 1, issues: 1 });
    expect(await restore(file)).toEqual(counts);
    for (const name of ['users', 'projects', 'issues', 'activitylogs']) {
      const original = await mongoose.connection.db.collection(name).find().sort({ _id: 1 }).toArray();
      const restored = await targetDb().collection(name).find().sort({ _id: 1 }).toArray();
      expect(restored, name).toEqual(original);
    }
  });

  it('refuses to restore over existing data', async () => {
    const { file } = await backup();
    await restore(file);
    await expect(restore(file)).rejects.toThrow('already has data');
    await expect(restore(file, mongoose.connection.db.databaseName)).rejects.toThrow(
      'already has data',
    );
  });

  it('recognises damaged, shortened and unrelated files', async () => {
    const { file } = await backup();
    const bytes = await readFile(file);
    const lines = gunzipSync(bytes).toString().split('\n');
    const damaged = {
      'cut-short': bytes.subarray(0, bytes.length / 2),
      'no-end': gzipSync(lines.slice(0, -2).join('\n') + '\n'),
      'missing-record': gzipSync([lines[0], ...lines.slice(2)].join('\n')),
      unrelated: gzipSync('{"hello":"world"}\n'),
      'not-gzip': Buffer.from('hello'),
    };
    for (const [name, content] of Object.entries(damaged)) {
      const copy = path.join(directory, name);
      await writeFile(copy, content);
      await expect(checkBackup(copy), name).rejects.toThrow('cannot be used');
      await expect(restore(copy), name).rejects.toThrow('cannot be used');
    }
    await expect(checkBackup(path.join(directory, 'missing'))).rejects.toThrow('cannot be used');
    expect(await targetDb().listCollections().toArray()).toEqual([]);
  });

  it('keeps only the newest backups and leaves other files alone', async () => {
    await writeFile(path.join(directory, 'notes.txt'), 'mine');
    const files = [];
    for (let count = 0; count < 4; count += 1) files.push((await backup({ keep: 2 })).file);
    expect(await listBackups(directory)).toEqual([files[3], files[2]]);
    expect(await readdir(directory)).toContain('notes.txt');
  });

  it('still uses backups made under the old name, and deletes the oldest first', async () => {
    const { file } = await backup();
    const oldName = 'deccandesk-2026-12-01T10-00-00-000Z.backup.gz';
    const text = gunzipSync(await readFile(file)).toString();
    const oldFile = path.join(directory, oldName);
    await writeFile(oldFile, gzipSync(text.replace('deccandeck-backup', 'deccandesk-backup')));
    expect(await listBackups(directory)).toEqual([file, oldFile]);
    expect(await restore(oldFile)).toEqual((await checkBackup(file)).counts);
    const { file: newest } = await backup({ keep: 2 });
    expect(await listBackups(directory)).toEqual([newest, file]);
  });

  it('keeps old backups and leaves nothing half-written when a backup fails', async () => {
    const { file } = await backup();
    await expect(backup({ keep: 1, minFreeBytes: Number.MAX_SAFE_INTEGER })).rejects.toThrow(
      'not enough free disk space',
    );
    const broken = { db: mongoose.connection.db, startSession: () => Promise.reject(new Error('lost')) };
    await expect(createBackup(broken, { directory, keep: 1 })).rejects.toThrow('lost');
    expect(await readdir(directory)).toEqual([path.basename(file)]);
  });
});

describe('automatic backups', () => {
  it('runs only when the newest backup is old enough', async () => {
    const options = { directory, keep: 7, everyHours: 24 };
    expect(await backupIfDue(options)).toBe(true);
    expect(await backupIfDue(options)).toBe(false);

    const [newest] = await listBackups(directory);
    const yesterday = new Date(Date.now() - 25 * 60 * 60 * 1000);
    await utimes(newest, yesterday, yesterday);
    expect(await backupIfDue(options)).toBe(true);
    expect(await listBackups(directory)).toHaveLength(2);
  });
});
