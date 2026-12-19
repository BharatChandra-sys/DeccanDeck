import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const commentSchema = new mongoose.Schema(
  {
    issue: { type: ObjectId, ref: 'Issue', required: true, immutable: true },
    author: { type: ObjectId, ref: 'User', required: true, immutable: true },
    content: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
    editedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

commentSchema.index({ issue: 1, createdAt: 1 });

export const Comment = mongoose.model('Comment', commentSchema);
