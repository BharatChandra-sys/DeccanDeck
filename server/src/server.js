import { app } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';

const RETRY_DELAY_MS = 5000;
const SHUTDOWN_TIMEOUT_MS = 10000;
let shuttingDown = false;

async function connectWithRetry() {
  while (!shuttingDown) {
    try {
      await connectDatabase(env.MONGODB_URI);
      return;
    } catch (err) {
      logger.error({ err }, 'Initial MongoDB connection failed, retrying');
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
}

const server = app.listen(env.PORT, (err) => {
  if (err) {
    logger.fatal({ err }, 'Server failed to start');
    process.exit(1);
  }
  logger.info({ port: env.PORT }, 'Server listening');
});

connectWithRetry();

function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Shutting down');
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
  server.close(async () => {
    await disconnectDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
