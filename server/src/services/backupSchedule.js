import { stat } from 'node:fs/promises';
import mongoose from 'mongoose';
import { isDatabaseConnected } from '../config/database.js';
import { logger } from '../config/logger.js';
import { createBackup, listBackups } from './backupService.js';

const FIRST_CHECK_MS = 60 * 1000;
const CHECK_EVERY_MS = 30 * 60 * 1000;

export async function backupIfDue({ directory, keep, everyHours }) {
  if (!isDatabaseConnected()) return false;
  const [newest] = await listBackups(directory);
  if (newest) {
    const age = Date.now() - (await stat(newest)).mtimeMs;
    if (age < everyHours * 60 * 60 * 1000) return false;
  }
  const { file, counts, deleted } = await createBackup(mongoose.connection, { directory, keep });
  logger.info({ file, counts, deleted }, 'Backup finished');
  return true;
}

// A failed backup is logged and tried again at the next check. It never stops the server.
export function startBackupSchedule(options) {
  let isRunning = false;
  const check = async () => {
    if (isRunning) return;
    isRunning = true;
    try {
      await backupIfDue(options);
    } catch (err) {
      logger.error({ err }, 'Backup failed');
    } finally {
      isRunning = false;
    }
  };
  setTimeout(check, FIRST_CHECK_MS).unref();
  setInterval(check, CHECK_EVERY_MS).unref();
}
