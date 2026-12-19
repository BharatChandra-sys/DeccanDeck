import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

export const MAX_REVISIONS = 50;

const revisionSchema = new mongoose.Schema(
  { content: { type: String, required: true }, writtenAt: { type: Date, required: true } },
  { _id: false },
);

const commentSchema = new mongoose.Schema(
  {
    issue: { type: ObjectId, ref: 'Issue', required: true, immutable: true },
    author: { type: ObjectId, ref: 'User', required: true, immutable: true },
    content: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
    editedAt: { type: Date, default: null },
    // Earlier versions, oldest first.
    revisions: { type: [revisionSchema], select: false },
  },
  { timestamps: { createdAt: true, updatedAt: false }, optimisticConcurrency: true },
);

commentSchema.index({ issue: 1, createdAt: 1 });

export const Comment = mongoose.model('Comment', commentSchema);
