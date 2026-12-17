import { AppError } from '../utils/AppError.js';

const API = 'https://api.github.com';
const TIMEOUT_MS = 10_000;

export const PAGE_SIZE = 30;
export const CHANGES_PAGE_SIZE = 100;
// GitHub search never returns more than 1000 results.
export const MAX_PAGE = Math.floor(1000 / PAGE_SIZE);

const repoNotFound = () =>
  new AppError(
    404,
    'GITHUB_REPO_NOT_FOUND',
    'GitHub has no public repository with that name. Check the spelling, for example "nodejs/node".',
  );

function limitReached(headers) {
  const seconds = Number(headers.get('retry-after')) || headers.get('x-ratelimit-reset') - Date.now() / 1000;
  const minutes = Math.max(1, Math.ceil(seconds / 60) || 1);
  return new AppError(
    503,
    'GITHUB_LIMIT_REACHED',
    `GitHub's request limit has been reached. Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`,
  );
}

async function request(path, params = {}) {
  const url = new URL(API + path);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);

  let response;
  let body;
  try {
    response = await fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'issue-importer',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    body = await response.json();
  } catch {
    throw new AppError(502, 'GITHUB_UNAVAILABLE', 'GitHub could not be reached. Try again shortly.');
  }
  if (response.ok) return body;
  if (response.status === 429 || response.status === 403) throw limitReached(response.headers);
  if ([404, 410, 422, 451].includes(response.status)) throw repoNotFound();
  throw new AppError(502, 'GITHUB_UNAVAILABLE', 'GitHub could not be reached. Try again shortly.');
}

// Removes GitHub search syntax, so the text cannot reach outside the chosen repository.
const plainWords = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}\s._#-]/gu, ' ').trim();

const searchIn = (repo, { search, page }) =>
  request('/search/issues', {
    q: `repo:${repo} is:issue is:open ${plainWords(search)}`.trim(),
    sort: 'created',
    order: 'desc',
    per_page: PAGE_SIZE,
    page,
  });

export async function searchOpenIssues(repo, query) {
  let name = repo;
  let result;
  try {
    result = await searchIn(name, query);
  } catch (error) {
    if (error.code !== 'GITHUB_REPO_NOT_FOUND') throw error;
    // Search does not follow renamed repositories, but this endpoint does.
    name = (await request(`/repos/${repo}`)).full_name;
    if (name.toLowerCase() === repo.toLowerCase()) throw error;
    result = await searchIn(name, query);
  }
  const prefix = `${API}/repos/`;
  const items = result.items.filter(
    (item) => item.repository_url.toLowerCase() === (prefix + name).toLowerCase(),
  );
  return {
    repo: items[0]?.repository_url.slice(prefix.length) ?? name,
    items,
    total: result.total_count,
  };
}

export const listChangedIssues = (repo, since, page) =>
  request(`/repos/${repo}/issues`, {
    state: 'all',
    since: since.toISOString(),
    sort: 'updated',
    direction: 'asc',
    per_page: CHANGES_PAGE_SIZE,
    page,
  });
