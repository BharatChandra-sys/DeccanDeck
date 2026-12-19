import * as myWorkService from '../services/myWorkService.js';
import * as notificationService from '../services/notificationService.js';
import {
  listMyIssuesSchema,
  listNotificationsSchema,
  markAsReadSchema,
  searchSchema,
  summarySchema,
} from '../validators/meValidators.js';

export async function getSummary(req, res) {
  const query = summarySchema.parse(req.query);
  const summary = await myWorkService.getMySummary(req.userId, query);
  res.json({ success: true, data: { summary } });
}

export async function listIssues(req, res) {
  const query = listMyIssuesSchema.parse(req.query);
  res.json({ success: true, data: await myWorkService.listMyIssues(req.userId, query) });
}

export async function search(req, res) {
  const query = searchSchema.parse(req.query);
  res.json({ success: true, data: await myWorkService.searchEverything(req.userId, query) });
}

export async function listNotifications(req, res) {
  const query = listNotificationsSchema.parse(req.query);
  res.json({ success: true, data: await notificationService.listNotifications(req.userId, query) });
}

export async function markAsRead(req, res) {
  const { id } = markAsReadSchema.parse(req.body ?? {});
  await notificationService.markAsRead(req.userId, id);
  res.json({ success: true, data: null });
}
