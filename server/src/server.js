import { app } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { version } from './config/version.js';
import { startBackupSchedule } from './services/backupSchedule.js';

const RETRY_DELAY_MS = 5000;
const SHUTDOWN_TIMEOUT_MS = 10000;
const REQUEST_TIMEOUT_MS = 30000;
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
  const settings = {
    version,
    node: process.version,
    mode: env.NODE_ENV,
    port: env.PORT,
    keepsLogFiles: Boolean(env.LOG_DIR),
    makesBackups: Boolean(env.BACKUP_DIR),
  };
  logger.info(settings, 'Server listening');
});

server.requestTimeout = REQUEST_TIMEOUT_MS;

connectWithRetry();

if (env.BACKUP_DIR) {
  startBackupSchedule({
    directory: env.BACKUP_DIR,
    keep: env.BACKUP_KEEP,
    everyHours: env.BACKUP_EVERY_HOURS,
  });
}

function shutdown(reason, exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ reason }, 'Shutting down');
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
  server.close(async () => {
    await disconnectDatabase();
    process.exit(exitCode);
  });
}

for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => shutdown(signal));

// After an unexpected error the state cannot be trusted, so finish open requests and stop.
for (const event of ['uncaughtException', 'unhandledRejection']) {
  process.on(event, (err) => {
    logger.fatal({ err }, 'Unexpected error, stopping');
    shutdown(event, 1);
  });
}
