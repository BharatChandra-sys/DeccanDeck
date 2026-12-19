import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';

const LEVELS = { 10: 'TRACE', 20: 'DEBUG', 30: 'INFO', 40: 'WARN', 50: 'ERROR', 60: 'FATAL' };
const WARN = 40;
const ERROR = 50;

// Returns null for lines that are not from our logger, such as those a hosting service adds.
function parseLine(line) {
  const start = line.indexOf('{"level":');
  if (start === -1) return null;
  try {
    return JSON.parse(line.slice(start));
  } catch {
    return null;
  }
}

function isWanted(entry, { errors, problems, slow, request, user }) {
  if (errors && entry.level < ERROR) return false;
  if (problems && entry.level < WARN) return false;
  if (slow && !entry.isSlow) return false;
  if (request && entry.requestId !== request) return false;
  return !user || entry.userId === user;
}

// Returns the newest entries that match, oldest first.
export async function readLogs(files, { last = 50, ...filter } = {}) {
  let found = [];
  for (const file of files) {
    for await (const line of createInterface({ input: createReadStream(file) })) {
      const entry = parseLine(line);
      if (!entry || !isWanted(entry, filter)) continue;
      found.push(entry);
      if (found.length > last * 2) found = found.slice(-last);
    }
  }
  return found.slice(-last);
}

export function describeEntry(entry) {
  const { time, level, msg, method, path, status, durationMs, errorCode, invalidFields } = entry;
  const parts = [
    String(time).replace('T', ' ').slice(0, 19),
    (LEVELS[level] ?? String(level)).padEnd(5),
    method ? `${method} ${path} ${status} ${durationMs}ms` : msg,
    entry.version && `version ${entry.version}`,
    errorCode,
    invalidFields?.length > 0 && `fields: ${invalidFields.join(', ')}`,
    entry.isSlow && 'SLOW',
    entry.userId && `user ${entry.userId}`,
    entry.requestId,
  ];
  const stack = entry.err?.stack ?? entry.err?.message;
  return parts.filter(Boolean).join('  ') + (stack ? `\n    ${stack.replace(/\n/g, '\n    ')}` : '');
}
