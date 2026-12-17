import * as commentService from '../services/commentService.js';
import { createCommentSchema, listCommentsSchema } from '../validators/commentValidators.js';

export async function createComment(req, res) {
  const input = createCommentSchema.parse(req.body);
  const comment = await commentService.createComment(req.issue, req.userId, input);
  res.status(201).json({ success: true, data: { comment } });
}

export async function listComments(req, res) {
  const query = listCommentsSchema.parse(req.query);
  res.json({ success: true, data: await commentService.listComments(req.issue, query) });
}
