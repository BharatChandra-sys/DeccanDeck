import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import { GithubRepo } from '../models/GithubRepo.js';
import { Issue } from '../models/Issue.js';
import { AppError } from '../utils/AppError.js';
import { recordActivity } from './activityService.js';
import { ACCESS_LOST, findRepoAccess, getSyncToken } from './githubAccess.js';
import {
  CHANGES_PAGE_SIZE,
  listChangedIssues,
  MAX_PAGE,
  PAGE_SIZE,
  searchOpenIssues,
} from './githubClient.js';
import { reserveAssignee } from './issueService.js';
import { reserveAccess } from './projectAccess.js';

const MAX_REPOS = 5;
const MAX_CHANGE_PAGES = 3;
const MINUTE = 60_000;
export const SYNC_INTERVAL_MS = 10 * MINUTE;
// GitHub's search results can lag behind, so the first check looks back a little.
const FIRST_CHECK_OVERLAP_MS = 60 * MINUTE;

const SHORTENED = '\n\n(Shortened. The full text is on GitHub.)';

const shorten = (text, limit, ending) =>
  text.length <= limit ? text : text.slice(0, limit - ending.length).trimEnd() + ending;

const fingerprint = (text) => createHash('sha256').update(text).digest('hex');

function readText({ number, title, body }) {
  const cleanTitle = title.trim();
  const cleanBody = (body ?? '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return {
    title: cleanTitle.length < 3 ? `GitHub issue ${number}` : shorten(cleanTitle, 120, '…'),
    description: shorten(cleanBody, 5000, SHORTENED),
  };
}

const toPublicRepo = (repo) => ({
  id: repo.id,
  name: repo.name,
  isPrivate: repo.isPrivate,
  hasLostAccess: repo.hasLostAccess,
  syncedAt: repo.syncedAt,
});

export async function listRepos(project) {
  const repos = await GithubRepo.find({ project: project._id }).sort({ name: 1 });
  return repos.map(toPublicRepo);
}

export async function removeRepo(project, repoId) {
  const { deletedCount } = await GithubRepo.deleteOne({ _id: repoId, project: project._id });
  if (deletedCount === 0) {
    throw new AppError(404, 'REPO_NOT_FOUND', 'This repository is not connected to the project.');
  }
}

export async function previewIssues({ project, userId }, query) {
  const { token, source } = await findRepoAccess(userId, query.repo);
  const { repo, items, total } = await searchOpenIssues(query.repo, query, token);
  const existing = await Issue.find({
    project: project._id,
    'github.id': { $in: items.map((item) => item.id) },
  }).select('github.id');
  const importedAs = new Map(existing.map((issue) => [issue.github.id, issue.id]));
  return {
    repo,
    isPrivate: source?.isPrivate ?? false,
    issues: items.map((item) => ({
      number: item.number,
      title: item.title,
      author: item.user?.login ?? null,
      labels: item.labels.map((label) => label.name).slice(0, 4),
      comments: item.comments,
      createdAt: item.created_at,
      issueId: importedAs.get(item.id) ?? null,
    })),
    pagination: {
      page: query.page,
      limit: PAGE_SIZE,
      total,
      totalPages: Math.min(MAX_PAGE, Math.ceil(total / PAGE_SIZE)),
    },
  };
}

async function connectRepo(project, name, source, session) {
  const existing = await GithubRepo.findOne({ project: project._id, name }).session(session);
  if (existing) {
    if (source) await existing.set({ ...source, hasLostAccess: false }).save({ session });
    return;
  }
  const count = await GithubRepo.countDocuments({ project: project._id }).session(session);
  if (count >= MAX_REPOS) {
    throw new AppError(
      409,
      'REPO_LIMIT_REACHED',
      `A project can follow ${MAX_REPOS} repositories. Stop following one first.`,
    );
  }
  const now = new Date();
  const cursor = new Date(now - FIRST_CHECK_OVERLAP_MS);
  await GithubRepo.create(
    [{ ...source, project: project._id, name, cursor, attemptedAt: now, syncedAt: now }],
    { session },
  );
}

// The search runs again here, so the saved text comes from GitHub and not from the browser.
export async function importIssues(request, { numbers, assignee, priority, severity, ...query }) {
  const { userId } = request;
  const { token, source } = await findRepoAccess(userId, query.repo);
  const { repo, items } = await searchOpenIssues(query.repo, query, token);
  const chosen = items.filter((item) => numbers.includes(item.number));
  if (chosen.length === 0) {
    throw new AppError(
      409,
      'GITHUB_ISSUES_CHANGED',
      'These issues are no longer open on GitHub. Search again to refresh the list.',
    );
  }

  return mongoose.connection.transaction(async (session) => {
    const context = await reserveAccess(request, session, 'admin');
    const { project } = context;
    const existing = await Issue.find({
      project: project._id,
      'github.id': { $in: chosen.map((item) => item.id) },
    })
      .select('github.id')
      .session(session);
    const known = new Set(existing.map((issue) => issue.github.id));
    const fresh = chosen.filter((item) => !known.has(item.id));

    if (fresh.length > 0) {
      await connectRepo(project, repo, source, session);
      if (assignee) await reserveAssignee(project._id, assignee, session);
    }
    for (const item of fresh) {
      const text = readText(item);
      const [issue] = await Issue.create(
        [
          {
            ...text,
            project: project._id,
            reporter: userId,
            assignee,
            priority,
            severity,
            github: {
              id: item.id,
              repo,
              number: item.number,
              author: item.user?.login ?? null,
              state: 'open',
              title: text.title,
              bodyHash: fingerprint(text.description),
            },
          },
        ],
        { session },
      );
      const changes = { repo, number: item.number };
      await recordActivity([{ action: 'ISSUE_IMPORTED', changes }], context, issue, session);
    }
    return { imported: fresh.length, skipped: numbers.length - fresh.length };
  });
}

// Text the team has edited is kept. Status is never changed, because that is the team's decision.
async function applyChanges(context, issueId, item) {
  return mongoose.connection.transaction(async (session) => {
    const issue = await Issue.findById(issueId).session(session);
    if (!issue || issue.archivedAt || issue.status === 'CLOSED') return false;

    const { github } = issue;
    const incoming = readText(item);
    const bodyHash = fingerprint(incoming.description);
    const applied = [];
    const kept = [];

    if (incoming.title !== github.title) {
      if (issue.title === github.title) {
        issue.title = incoming.title;
        applied.push('title');
      } else kept.push('title');
      github.title = incoming.title;
    }
    if (bodyHash !== github.bodyHash) {
      if (fingerprint(issue.description) === github.bodyHash) {
        issue.description = incoming.description;
        applied.push('description');
      } else kept.push('description');
      github.bodyHash = bodyHash;
    }

    const entries = [];
    if (applied.length + kept.length > 0) {
      entries.push({ action: 'GITHUB_UPDATED', changes: { applied, kept } });
    }
    if (item.state !== github.state) {
      github.state = item.state;
      entries.push({ action: item.state === 'closed' ? 'GITHUB_CLOSED' : 'GITHUB_REOPENED' });
    }
    if (entries.length === 0) return false;

    await issue.save({ session });
    await recordActivity(entries, { ...context, userId: null }, issue, session);
    return true;
  });
}

async function syncRepo(context, repo) {
  const startedAt = new Date();
  let updated = 0;
  let cursor = repo.cursor;
  let isCaughtUp = false;
  const token = await getSyncToken(repo);

  for (let page = 1; page <= MAX_CHANGE_PAGES && !isCaughtUp; page += 1) {
    const items = await listChangedIssues(repo.name, repo.cursor, page, token);
    const issues = await Issue.find({
      project: context.project._id,
      'github.id': { $in: items.filter((item) => !item.pull_request).map((item) => item.id) },
    }).select('github.id');
    const issueIds = new Map(issues.map((issue) => [issue.github.id, issue._id]));
    for (const item of items) {
      const issueId = issueIds.get(item.id);
      if (issueId && (await applyChanges(context, issueId, item))) updated += 1;
    }
    isCaughtUp = items.length < CHANGES_PAGE_SIZE;
    cursor = isCaughtUp ? new Date(startedAt - MINUTE) : new Date(items.at(-1).updated_at);
  }

  await GithubRepo.updateOne(
    { _id: repo._id },
    { $set: { cursor, hasLostAccess: false, ...(isCaughtUp && { syncedAt: startedAt }) } },
  );
  return updated;
}

export async function syncProject(context) {
  const { project } = context;
  const dueBefore = new Date(Date.now() - SYNC_INTERVAL_MS);
  const result = { checked: 0, updated: 0 };
  let failure;
  const repos = await GithubRepo.find({ project: project._id, attemptedAt: { $lte: dueBefore } });

  for (const { _id } of repos) {
    // Claiming the repository first stops two open tabs from checking it twice.
    const repo = await GithubRepo.findOneAndUpdate(
      { _id, attemptedAt: { $lte: dueBefore } },
      { $set: { attemptedAt: new Date() } },
    );
    if (!repo) continue;
    // One repository that fails must not stop the others from being checked.
    try {
      result.updated += await syncRepo(context, repo);
      result.checked += 1;
    } catch (error) {
      if (error.code === ACCESS_LOST) {
        await GithubRepo.updateOne({ _id }, { $set: { hasLostAccess: true } });
      } else failure ??= error;
    }
  }
  if (failure) throw failure;
  return { ...result, repos: await listRepos(project) };
}
