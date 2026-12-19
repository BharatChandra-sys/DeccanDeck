import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

export const STATUSES = ['REPORTED', 'TRIAGED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
export const FINISHED_STATUSES = ['RESOLVED', 'CLOSED'];
export const LEVELS = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

const githubSourceSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    repo: { type: String, required: true },
    number: { type: Number, required: true },
    author: { type: String, default: null },
    state: { type: String, enum: ['open', 'closed'], required: true },
    // The text last seen on GitHub, used to tell whether the team has edited it since.
    title: { type: String, required: true },
    bodyHash: { type: String, required: true },
  },
  { _id: false },
);

const issueSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, trim: true, default: '', maxlength: 5000 },
    project: { type: ObjectId, ref: 'Project', required: true, immutable: true },
    reporter: { type: ObjectId, ref: 'User', required: true, immutable: true },
    assignee: { type: ObjectId, ref: 'User', default: null },
    severity: { type: String, enum: LEVELS, required: true },
    priority: { type: String, enum: LEVELS, required: true },
    status: { type: String, enum: STATUSES, default: 'REPORTED' },
    labels: [ObjectId],
    dueDate: { type: Date, default: null },
    archivedAt: { type: Date, default: null },
    github: { type: githubSourceSchema, default: null },
  },
  { timestamps: true, optimisticConcurrency: true, versionKey: 'version' },
);

issueSchema.index({ project: 1, createdAt: -1 });
issueSchema.index({ project: 1, status: 1 });
issueSchema.index({ project: 1, assignee: 1 });
issueSchema.index({ project: 1, reporter: 1 });
issueSchema.index(
  { project: 1, 'github.id': 1 },
  { unique: true, partialFilterExpression: { 'github.id': { $exists: true } } },
);

export const Issue = mongoose.model('Issue', issueSchema);
