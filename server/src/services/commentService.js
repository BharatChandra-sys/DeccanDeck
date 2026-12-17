import { Comment } from '../models/Comment.js';
import { AppError } from '../utils/AppError.js';
import { paginationResult } from '../utils/pagination.js';

const AUTHOR = { path: 'author', select: 'name' };

function toPublicComment(comment) {
  return {
    id: String(comment._id),
    content: comment.content,
    author: { id: String(comment.author._id), name: comment.author.name },
    createdAt: comment.createdAt,
  };
}

export async function createComment(issue, userId, { content }) {
  if (issue.archivedAt) {
    throw new AppError(409, 'ISSUE_ARCHIVED', 'This issue is archived and cannot be changed.');
  }
  const comment = await Comment.create({ issue: issue._id, author: userId, content });
  return toPublicComment(await comment.populate(AUTHOR));
}

export async function listComments(issue, query) {
  const { page, limit } = query;
  const filter = { issue: issue._id };
  const [comments, total] = await Promise.all([
    Comment.find(filter)
      .sort({ createdAt: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(AUTHOR),
    Comment.countDocuments(filter),
  ]);
  return {
    comments: comments.map(toPublicComment),
    pagination: paginationResult(query, total),
  };
}
