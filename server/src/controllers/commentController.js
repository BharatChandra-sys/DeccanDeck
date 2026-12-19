import * as commentService from '../services/commentService.js';
import { commentSchema, listCommentsSchema } from '../validators/commentValidators.js';
import { objectIdSchema } from '../validators/commonValidators.js';

const contextOf = ({ project, issue, userId, id }) => ({ project, issue, userId, requestId: id });

export async function createComment(req, res) {
  const input = commentSchema.parse(req.body);
  const comment = await commentService.createComment(contextOf(req), input);
  res.status(201).json({ success: true, data: { comment } });
}

export async function updateComment(req, res) {
  const commentId = objectIdSchema.parse(req.params.commentId);
  const input = commentSchema.parse(req.body);
  const comment = await commentService.updateComment(contextOf(req), commentId, input);
  res.json({ success: true, data: { comment } });
}

export async function deleteComment(req, res) {
  await commentService.deleteComment(contextOf(req), objectIdSchema.parse(req.params.commentId));
  res.json({ success: true, data: null });
}

export async function listRevisions(req, res) {
  const commentId = objectIdSchema.parse(req.params.commentId);
  const revisions = await commentService.listRevisions(req.issue, commentId);
  res.json({ success: true, data: { revisions } });
}

export async function listComments(req, res) {
  const query = listCommentsSchema.parse(req.query);
  res.json({ success: true, data: await commentService.listComments(req.issue, query) });
}
