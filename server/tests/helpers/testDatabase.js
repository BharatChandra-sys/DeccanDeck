import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';

let replSet;

export async function startTestDatabase() {
  replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
    instanceOpts: [{ launchTimeout: 120000 }],
  });
  await connectDatabase(replSet.getUri());
}

export async function stopTestDatabase() {
  await disconnectDatabase();
  await replSet?.stop();
}
