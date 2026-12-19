import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { canReadRepo, getRepoToken } from './githubAppClient.js';
import { isGithubAppReady } from './githubAccountService.js';

export const ACCESS_LOST = 'GITHUB_ACCESS_LOST';

// Public repositories also work without a token, only with a lower request limit.
async function tokenOrPublic(repo, getToken) {
  try {
    return await getToken();
  } catch (error) {
    if (error.code === ACCESS_LOST && !repo.isPrivate) return undefined;
    throw error;
  }
}

// Asks GitHub every time, so someone who lost access there loses it here as well.
export async function findRepoAccess(userId, name) {
  if (!isGithubAppReady) return {};
  const { github } = await User.findById(userId).select('+github.repos');
  const repo = github?.repos?.find((item) => item.name.toLowerCase() === name.toLowerCase());
  if (!repo) return {};

  const source = { installation: repo.installation, repoId: repo.id, isPrivate: repo.isPrivate };
  const token = await tokenOrPublic(source, async () => {
    const candidate = await getRepoToken(source);
    const account = { login: github.login, githubId: github.id, repo: repo.name };
    if (!(await canReadRepo({ ...account, token: candidate }))) {
      throw new AppError(403, ACCESS_LOST, 'You no longer have access to this repository on GitHub.');
    }
    return candidate;
  });
  return token ? { token, source } : {};
}

export const getSyncToken = (repo) =>
  repo.installation && isGithubAppReady ? tokenOrPublic(repo, () => getRepoToken(repo)) : undefined;
