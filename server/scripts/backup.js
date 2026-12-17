import path from 'node:path';
import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import {
  checkBackup,
  createBackup,
  listBackups,
  restoreBackup,
} from '../src/services/backupService.js';

const directory = path.resolve(env.BACKUP_DIR ?? 'backups');
const [command, file, target] = process.argv.slice(2);

const HELP = `Use one of:
  npm run backup                               make a backup now
  npm run backup:list                          list the backups
  npm run backup:check -- <file>               check that a backup can be used
  npm run backup:restore -- <file> <database>  restore into a new, empty database`;

const show = (counts) =>
  Object.entries(counts)
    .map(([name, count]) => `  ${name}: ${count}`)
    .join('\n');

async function withDatabase(action) {
  const connection = mongoose.createConnection(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });
  try {
    await connection.asPromise();
    return await action(connection);
  } finally {
    await connection.close();
  }
}

const commands = {
  async create() {
    const result = await withDatabase((connection) =>
      createBackup(connection, { directory, keep: env.BACKUP_KEEP }),
    );
    console.log(`Saved and checked: ${result.file}\n${show(result.counts)}`);
  },
  async list() {
    const files = await listBackups(directory);
    console.log(files.length > 0 ? files.join('\n') : `No backups in ${directory}`);
  },
  async check() {
    const { database, createdAt, counts } = await checkBackup(path.resolve(file));
    console.log(`Good. "${database}" on ${createdAt.toISOString()}\n${show(counts)}`);
  },
  async restore() {
    if (!/^[\w-]{1,38}$/.test(target ?? '')) throw new Error(HELP);
    const counts = await withDatabase((connection) =>
      restoreBackup(connection.getClient(), path.resolve(file), target),
    );
    console.log(`Restored into "${target}"\n${show(counts)}`);
  },
};

try {
  const needsFile = ['check', 'restore'].includes(command);
  if (!commands[command] || (needsFile && !file)) throw new Error(HELP);
  await commands[command]();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
