import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { request } from './githubClient.js';

const PER_PAGE = 100;
const MAX_REPO_PAGES = 3;
const REFRESH_EARLY_MS = 5 * 60 * 1000;

const tokens = new Map();

function appToken() {
  const now = Math.floor(Date.now() / 1000);
  const key = Buffer.from(env.GITHUB_APP_PRIVATE_KEY, 'base64').toString('utf8');
  return jwt.sign({ iss: env.GITHUB_APP_CLIENT_ID, iat: now - 60, exp: now + 9 * 60 }, key, {
    algorithm: 'RS256',
  });
}

// The token can only read issues, only in this one repository, and lasts an hour.
export async function getRepoToken({ installation, repoId }) {
  const key = `${installation}:${repoId}`;
  const saved = tokens.get(key);
  if (saved && saved.expiresAt - REFRESH_EARLY_MS > Date.now()) return saved.token;

  tokens.delete(key);
  const result = await request(`/app/installations/${installation}/access_tokens`, {
    method: 'POST',
    token: appToken(),
    body: { repository_ids: [repoId], permissions: { issues: 'read', metadata: 'read' } },
  });
  tokens.set(key, { token: result.token, expiresAt: Date.parse(result.expires_at) });
  return result.token;
}

export async function canReadRepo({ login, githubId, repo, token }) {
  const path = `/repos/${repo}/collaborators/${encodeURIComponent(login)}/permission`;
  const { permission, user } = await request(path, { token });
  // A login can be given up and taken by someone else, but the ID never changes hands.
  return permission !== 'none' && user?.id === githubId;
}

export async function exchangeCode({ code, verifier, redirectUri }) {
  const { access_token: token } = await request('https://github.com/login/oauth/access_token', {
    method: 'POST',
    body: {
      client_id: env.GITHUB_APP_CLIENT_ID,
      client_secret: env.GITHUB_APP_CLIENT_SECRET,
      code,
      redirect_uri: redirectUri,
      code_verifier: verifier,
    },
  });
  if (!token) throw new AppError(400, 'GITHUB_SIGN_IN_FAILED', 'GitHub did not accept this sign-in.');
  return token;
}

async function listRepos(token) {
  const { installations } = await request('/user/installations', {
    token,
    params: { per_page: PER_PAGE },
  });
  const repos = [];
  for (const { id: installation, suspended_at: suspendedAt } of installations) {
    if (suspendedAt) continue;
    for (let page = 1; page <= MAX_REPO_PAGES; page += 1) {
      const { repositories } = await request(`/user/installations/${installation}/repositories`, {
        token,
        params: { per_page: PER_PAGE, page },
      });
      repos.push(
        ...repositories.map(({ id, full_name: name, private: isPrivate }) => ({
          id,
          name,
          isPrivate,
          installation,
        })),
      );
      if (repositories.length < PER_PAGE) break;
    }
  }
  return repos;
}

export async function readAccount(token) {
  const [profile, emails, repos] = await Promise.all([
    request('/user', { token }),
    request('/user/emails', { token, params: { per_page: PER_PAGE } }),
    listRepos(token),
  ]);
  return {
    id: profile.id,
    login: profile.login,
    name: profile.name,
    email: emails.find(({ primary, verified }) => primary && verified)?.email.toLowerCase() ?? null,
    repos,
  };
}

// The token has done its job once the account was read, so it is never stored.
export async function revokeToken(token) {
  const basic = Buffer.from(`${env.GITHUB_APP_CLIENT_ID}:${env.GITHUB_APP_CLIENT_SECRET}`);
  await request(`/applications/${env.GITHUB_APP_CLIENT_ID}/token`, {
    method: 'DELETE',
    authorization: `Basic ${basic.toString('base64')}`,
    body: { access_token: token },
  });
}
