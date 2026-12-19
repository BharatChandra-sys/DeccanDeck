import { pingDatabase } from '../config/database.js';
import { version } from '../config/version.js';
import { isGithubAppReady } from '../services/githubAccountService.js';
import { AppError } from '../utils/AppError.js';

export function getLiveness(req, res) {
  res.json({ success: true, data: { status: 'alive' } });
}

export function getAbout(req, res) {
  res.json({ success: true, data: { version, hasGithubSignIn: isGithubAppReady } });
}

export async function getReadiness(req, res) {
  if (!(await pingDatabase())) {
    throw new AppError(503, 'NOT_READY', 'The service is not ready to accept requests.');
  }
  res.json({ success: true, data: { status: 'ready' } });
}
