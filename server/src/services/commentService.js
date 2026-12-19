import mongoose from 'mongoose';
import { Comment } from '../models/Comment.js';
import { AppError } from '../utils/AppError.js';
import { paginationResult } from '../utils/pagination.js';
import { recordActivity } from './activityService.js';
import { notifyAboutComment } from './notificationService.js';
import { hasRole } from './permissions.js';

const AUTHOR = { path: 'author', select: 'name' };

function toPublicComment(comment) {
  return {
    id: String(comment._id),
    content: comment.content,
    author: { id: String(comment.author._id), name: comment.author.name },
    createdAt: comment.createdAt,
    editedAt: comment.editedAt,
  };
}

function assertNotArchived(issue) {
  if (issue.archivedAt) {
    throw new AppError(409, 'ISSUE_ARCHIVED', 'This issue is archived and cannot be changed.');
  }
}

async function findComment(issue, commentId) {
  const comment = await Comment.findOne({ _id: commentId, issue: issue._id });
  if (!comment) throw new AppError(404, 'COMMENT_NOT_FOUND', 'This comment no longer exists.');
  return comment;
}

export async function createComment(context, { content }) {
  const { issue, userId } = context;
  assertNotArchived(issue);
  const comment = await mongoose.connection.transaction(async (session) => {
    const [created] = await Comment.create([{ issue: issue._id, author: userId, content }], {
      session,
    });
    await notifyAboutComment(context, session);
    return created;
  });
  return toPublicComment(await comment.populate(AUTHOR));
}

export async function updateComment({ issue, userId }, commentId, { content }) {
  assertNotArchived(issue);
  const comment = await findComment(issue, commentId);
  if (!comment.author.equals(userId)) {
    throw new AppError(403, 'NOT_COMMENT_AUTHOR', 'Only the person who wrote a comment can edit it.');
  }
  comment.content = content;
  if (comment.isModified('content')) comment.editedAt = new Date();
  await comment.save();
  return toPublicComment(await comment.populate(AUTHOR));
}

export async function deleteComment(context, commentId) {
  const { project, issue, userId } = context;
  assertNotArchived(issue);
  const comment = await findComment(issue, commentId);
  if (!comment.author.equals(userId) && !hasRole(project, userId, 'admin')) {
    throw new AppError(403, 'NOT_COMMENT_AUTHOR', 'Only its author or an admin can delete a comment.');
  }
  await mongoose.connection.transaction(async (session) => {
    await Comment.deleteOne({ _id: comment._id }, { session });
    await recordActivity([{ action: 'COMMENT_DELETED' }], context, issue, session);
  });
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
