import { readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import pino from 'pino';

const FILE_NAME = /^deccande[cs]k-(\d{4}-\d{2}-\d{2})\.log$/;
const DAY_MS = 24 * 60 * 60 * 1000;
const dayOf = (time) => new Date(time).toISOString().slice(0, 10);

// Writes one log file per day. Problems with the file never stop the server.
export function dailyLogFile({ directory, keepDays, now = Date.now }) {
  let day;
  let file = null;

  const giveUpForToday = (error) => {
    file = null;
    process.stderr.write(`Log file is unavailable: ${error.message}\n`);
  };

  function deleteOldFiles() {
    const oldest = dayOf(now() - (keepDays - 1) * DAY_MS);
    for (const name of readdirSync(directory)) {
      const match = name.match(FILE_NAME);
      if (match && match[1] < oldest) rmSync(path.join(directory, name));
    }
  }

  function openToday() {
    day = dayOf(now());
    try {
      file?.end();
      const dest = path.join(directory, `deccandeck-${day}.log`);
      file = pino.destination({ dest, mkdir: true, sync: true });
      file.on('error', giveUpForToday);
      deleteOldFiles();
    } catch (error) {
      giveUpForToday(error);
    }
  }

  return {
    write(line) {
      if (dayOf(now()) !== day) openToday();
      try {
        file?.write(line);
      } catch (error) {
        giveUpForToday(error);
      }
    },
  };
}
