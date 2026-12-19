import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { env } from '../src/config/env.js';
import { describeEntry, readLogs } from '../src/utils/logReader.js';

const HELP = `Use:
  npm run logs                        the last 50 lines
  npm run logs -- --errors            only errors
  npm run logs -- --problems          errors and refused requests
  npm run logs -- --slow              only slow requests
  npm run logs -- --request req_...   everything about one request
  npm run logs -- --user <id>         everything one person did
  npm run logs -- --last 200          more lines
  npm run logs -- <file>              read another file, such as one saved from Render`;

const options = {
  errors: { type: 'boolean' },
  problems: { type: 'boolean' },
  slow: { type: 'boolean' },
  request: { type: 'string' },
  user: { type: 'string' },
  last: { type: 'string', default: '50' },
  help: { type: 'boolean' },
};

async function dailyFiles() {
  const directory = path.resolve(env.LOG_DIR ?? 'logs');
  const names = await readdir(directory).catch(() => []);
  const daily = names.filter((name) => /^deccandeck-\d{4}-\d{2}-\d{2}\.log$/.test(name)).sort();
  if (daily.length === 0) throw new Error(`No log files in ${directory}. Is LOG_DIR set?`);
  return daily.map((name) => path.join(directory, name));
}

try {
  const { values, positionals } = parseArgs({ options, allowPositionals: true });
  const last = Number(values.last);
  if (values.help || !Number.isInteger(last) || last < 1) throw new Error(HELP);
  const files = positionals.length > 0 ? positionals : await dailyFiles();
  const entries = await readLogs(files, { ...values, last });
  console.log(entries.length > 0 ? entries.map(describeEntry).join('\n') : 'Nothing found.');
} catch (error) {
  console.error(error.code?.startsWith('ERR_PARSE_ARGS') ? HELP : error.message);
  process.exitCode = 1;
}
