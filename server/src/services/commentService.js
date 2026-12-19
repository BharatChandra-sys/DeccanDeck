import mongoose from 'mongoose';
import { Comment, MAX_REVISIONS } from '../models/Comment.js';
import { Issue } from '../models/Issue.js';
import { AppError } from '../utils/AppError.js';
import { paginationResult } from '../utils/pagination.js';
import { recordActivity } from './activityService.js';
import { notifyAboutComment } from './notificationService.js';
import { hasRole } from './permissions.js';
import { reserveAccess } from './projectAccess.js';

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

// Runs the change with the access and the issue as they are now.
const inTransaction = (request, change) =>
  mongoose.connection.transaction(async (session) => {
    const context = await reserveAccess(request, session);
    const issue = await Issue.findById(request.issue._id).session(session);
    if (!issue) throw new AppError(404, 'ISSUE_NOT_FOUND', 'Issue not found.');
    if (issue.archivedAt) {
      throw new AppError(409, 'ISSUE_ARCHIVED', 'This issue is archived and cannot be changed.');
    }
    return change({ ...context, issue }, session);
  });

async function findComment(issue, commentId, session = null) {
  const comment = await Comment.findOne({ _id: commentId, issue: issue._id })
    .select('+revisions')
    .session(session);
  if (!comment) throw new AppError(404, 'COMMENT_NOT_FOUND', 'This comment no longer exists.');
  return comment;
}

export async function createComment(request, { content }) {
  const comment = await inTransaction(request, async (context, session) => {
    const { issue, userId } = context;
    const [created] = await Comment.create([{ issue: issue._id, author: userId, content }], {
      session,
    });
    await notifyAboutComment(context, session);
    return created;
  });
  return toPublicComment(await comment.populate(AUTHOR));
}

export async function updateComment(request, commentId, { content }) {
  const saved = await inTransaction(request, async (context, session) => {
    const { issue, userId } = context;
    const comment = await findComment(issue, commentId, session);
    if (!comment.author.equals(userId)) {
      throw new AppError(
        403,
        'NOT_COMMENT_AUTHOR',
        'Only the person who wrote a comment can edit it.',
      );
    }
    if (comment.content === content) return comment;
    const previous = { content: comment.content, writtenAt: comment.editedAt ?? comment.createdAt };
    comment.set({
      content,
      editedAt: new Date(),
      revisions: [...comment.revisions, previous].slice(-MAX_REVISIONS),
    });
    await comment.save({ session });
    await recordActivity([{ action: 'COMMENT_EDITED' }], context, issue, session);
    return comment;
  });
  return toPublicComment(await saved.populate(AUTHOR));
}

export async function deleteComment(request, commentId) {
  await inTransaction(request, async (context, session) => {
    const { project, issue, userId } = context;
    const comment = await findComment(issue, commentId, session);
    if (!comment.author.equals(userId) && !hasRole(project, userId, 'admin')) {
      throw new AppError(
        403,
        'NOT_COMMENT_AUTHOR',
        'Only its author or an admin can delete a comment.',
      );
    }
    const entry = { action: 'COMMENT_DELETED', changes: { author: comment.author } };
    await Comment.deleteOne({ _id: comment._id }, { session });
    await recordActivity([entry], context, issue, session);
  });
}

export async function listRevisions(issue, commentId) {
  const { content, createdAt, editedAt, revisions } = await findComment(issue, commentId);
  return [
    ...revisions.map((revision) => ({ content: revision.content, writtenAt: revision.writtenAt })),
    { content, writtenAt: editedAt ?? createdAt },
  ].reverse();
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
