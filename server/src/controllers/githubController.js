import * as githubService from '../services/githubService.js';
import { objectIdSchema } from '../validators/commonValidators.js';
import { importSchema, previewSchema } from '../validators/githubValidators.js';

const contextOf = ({ project, userId, id }) => ({ project, userId, requestId: id });

export async function listRepos(req, res) {
  res.json({ success: true, data: { repos: await githubService.listRepos(req.project) } });
}

export async function previewIssues(req, res) {
  const query = previewSchema.parse(req.query);
  res.json({ success: true, data: await githubService.previewIssues(contextOf(req), query) });
}

export async function importIssues(req, res) {
  const result = await githubService.importIssues(contextOf(req), importSchema.parse(req.body));
  res.status(201).json({ success: true, data: result });
}

export async function syncProject(req, res) {
  res.json({ success: true, data: await githubService.syncProject(contextOf(req)) });
}

export async function removeRepo(req, res) {
  await githubService.removeRepo(req.project, objectIdSchema.parse(req.params.repoId));
  res.json({ success: true, data: null });
}
