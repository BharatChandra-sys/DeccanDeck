import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const githubRepoSchema = new mongoose.Schema(
  {
    project: { type: ObjectId, ref: 'Project', required: true, immutable: true },
    name: { type: String, required: true, maxlength: 140 },
    // Set when the repository is read through the GitHub App.
    repoId: { type: Number, default: null },
    installation: { type: Number, default: null },
    isPrivate: { type: Boolean, default: false },
    hasLostAccess: { type: Boolean, default: false },
    // Everything GitHub changed up to this moment has been applied.
    cursor: { type: Date, required: true },
    attemptedAt: { type: Date, required: true },
    syncedAt: { type: Date, required: true },
  },
  { timestamps: true },
);

githubRepoSchema.index({ project: 1, name: 1 }, { unique: true });

export const GithubRepo = mongoose.model('GithubRepo', githubRepoSchema);
