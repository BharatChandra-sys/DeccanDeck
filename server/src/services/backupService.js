import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, readdir, rename, rm, statfs } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGunzip, createGzip } from 'node:zlib';
import mongoose from 'mongoose';

const { EJSON } = mongoose.mongo.BSON;
const FORMAT = 'deccandeck-backup';
// Backups made before the project was renamed can still be used.
const OLD_FORMAT = 'deccandesk-backup';
const FILE_NAME = /^deccande[cs]k-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z\.backup\.gz$/;
const MIN_FREE_BYTES = 200 * 1024 * 1024;
const BATCH_SIZE = 500;

const dateIn = (name) => name.slice(name.indexOf('-') + 1);
const line = (value) => `${EJSON.stringify(value, { relaxed: false })}\n`;

async function collectionNames(db) {
  const collections = await db.listCollections({ type: 'collection' }).toArray();
  return collections
    .map(({ name }) => name)
    .filter((name) => !name.startsWith('system.'))
    .sort();
}

// The last line holds the totals, so a file that was cut short can be recognised.
async function* backupLines(connection, createdAt) {
  yield line({ format: FORMAT, version: 1, database: connection.db.databaseName, createdAt });
  const counts = {};
  // A snapshot shows every collection as it was at one moment, even while people are working.
  const session = await connection.startSession({ snapshot: true });
  try {
    for (const name of await collectionNames(connection.db)) {
      counts[name] = 0;
      for await (const document of connection.db.collection(name).find({}, { session })) {
        counts[name] += 1;
        yield line({ collection: name, document });
      }
    }
  } finally {
    await session.endSession();
  }
  yield line({ end: true, counts });
}

async function* readLines(file) {
  const input = createReadStream(file);
  const unzipped = input.pipe(createGunzip());
  input.on('error', (error) => unzipped.destroy(error));
  unzipped.setEncoding('utf8');
  let rest = '';
  for await (const chunk of unzipped) {
    const lines = (rest + chunk).split('\n');
    rest = lines.pop();
    for (const text of lines) yield EJSON.parse(text, { relaxed: false });
  }
  if (rest) throw new Error('The last line is incomplete.');
}

// Reads the whole file and compares what is inside with the totals at the end.
export async function checkBackup(file) {
  let header;
  let totals;
  const counts = {};
  try {
    for await (const entry of readLines(file)) {
      if (!header) {
        if (![FORMAT, OLD_FORMAT].includes(entry.format)) throw new Error('This is not a DeccanDeck backup.');
        header = entry;
      } else if (entry.end) {
        totals = entry.counts;
      } else {
        counts[entry.collection] = (counts[entry.collection] ?? 0) + 1;
      }
    }
    if (!totals) throw new Error('The end of the file is missing.');
    for (const name of new Set([...Object.keys(totals), ...Object.keys(counts)])) {
      if ((counts[name] ?? 0) !== Number(totals[name])) throw new Error(`"${name}" is incomplete.`);
    }
  } catch (cause) {
    throw new Error(`This backup cannot be used. ${cause.message}`, { cause });
  }
  for (const name of Object.keys(totals)) counts[name] ??= 0;
  return { database: header.database, createdAt: header.createdAt, counts };
}

export async function listBackups(directory) {
  const names = await readdir(directory).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  return names
    .filter((name) => FILE_NAME.test(name))
    .sort((a, b) => dateIn(b).localeCompare(dateIn(a)))
    .map((name) => path.join(directory, name));
}

export async function createBackup(connection, { directory, keep, minFreeBytes = MIN_FREE_BYTES }) {
  await mkdir(directory, { recursive: true });
  const { bavail, bsize } = await statfs(directory);
  if (bavail * bsize < minFreeBytes) {
    throw new Error('There is not enough free disk space for a backup.');
  }

  const createdAt = new Date();
  const name = `deccandeck-${createdAt.toISOString().replace(/[:.]/g, '-')}.backup.gz`;
  const file = path.join(directory, name);
  const unfinished = `${file}.part`;
  let counts;
  try {
    await pipeline(
      Readable.from(backupLines(connection, createdAt)),
      createGzip(),
      createWriteStream(unfinished, { mode: 0o600 }),
    );
    ({ counts } = await checkBackup(unfinished));
    await rename(unfinished, file);
  } catch (error) {
    await rm(unfinished, { force: true });
    throw error;
  }

  // Old backups go only after the new one has been checked.
  const old = (await listBackups(directory)).slice(keep);
  await Promise.all(old.map((oldFile) => rm(oldFile, { force: true })));
  return { file, counts, deleted: old.length };
}

// Restores into an empty database only, so it can never overwrite anything.
export async function restoreBackup(client, file, databaseName) {
  const { counts } = await checkBackup(file);
  const db = client.db(databaseName);
  for (const name of await collectionNames(db)) {
    if (await db.collection(name).findOne({}, { projection: { _id: 1 } })) {
      throw new Error(`The database "${databaseName}" already has data. Choose an empty one.`);
    }
  }

  let batch = [];
  let batchName;
  const saveBatch = async () => {
    if (batch.length > 0) await db.collection(batchName).insertMany(batch);
    batch = [];
  };
  for await (const { collection, document } of readLines(file)) {
    if (!collection) continue;
    if (collection !== batchName || batch.length >= BATCH_SIZE) {
      await saveBatch();
      batchName = collection;
    }
    batch.push(document);
  }
  await saveBatch();

  for (const [name, total] of Object.entries(counts)) {
    const restored = await db.collection(name).countDocuments();
    if (restored !== total) {
      throw new Error(`Only ${restored} of ${total} records in "${name}" were restored.`);
    }
  }
  return counts;
}
