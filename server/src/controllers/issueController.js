import { listIssueActivity } from '../services/activityService.js';
import * as issueService from '../services/issueService.js';
import {
  archiveIssueSchema,
  createIssueSchema,
  listActivitySchema,
  listIssuesSchema,
  transitionSchema,
  updateIssueSchema,
} from '../validators/issueValidators.js';

const contextOf = ({ project, issue, userId, id }) => ({ project, issue, userId, requestId: id });

export async function createIssue(req, res) {
  const issue = await issueService.createIssue(contextOf(req), createIssueSchema.parse(req.body));
  res.status(201).json({ success: true, data: { issue } });
}

export async function listIssues(req, res) {
  const query = listIssuesSchema.parse(req.query);
  res.json({ success: true, data: await issueService.listIssues(req.project, query) });
}

export async function getIssue(req, res) {
  res.json({ success: true, data: { issue: await issueService.getIssueDetails(req.issue) } });
}

export async function updateIssue(req, res) {
  const issue = await issueService.updateIssue(contextOf(req), updateIssueSchema.parse(req.body));
  res.json({ success: true, data: { issue } });
}

export async function transitionIssue(req, res) {
  const input = transitionSchema.parse(req.body);
  const issue = await issueService.transitionIssue(contextOf(req), input);
  res.json({ success: true, data: { issue } });
}

export async function archiveIssue(req, res) {
  const issue = await issueService.archiveIssue(contextOf(req), archiveIssueSchema.parse(req.body));
  res.json({ success: true, data: { issue } });
}

export async function restoreIssue(req, res) {
  const issue = await issueService.restoreIssue(contextOf(req), archiveIssueSchema.parse(req.body));
  res.json({ success: true, data: { issue } });
}

export async function listActivity(req, res) {
  const query = listActivitySchema.parse(req.query);
  res.json({ success: true, data: await listIssueActivity(req.issue, query) });
}
