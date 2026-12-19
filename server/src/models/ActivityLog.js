import mongoose from 'mongoose';

const { ObjectId, Mixed } = mongoose.Schema.Types;

const activityLogSchema = new mongoose.Schema(
  {
    project: { type: ObjectId, ref: 'Project', required: true },
    // Empty for changes to the project itself, such as adding a member.
    issue: {
      type: ObjectId,
      ref: 'Issue',
      default: null,
      required() {
        return !/^(PROJECT|MEMBER)_/.test(this.action);
      },
    },
    // Changes that came from GitHub have no DeccanDeck user behind them.
    actor: {
      type: ObjectId,
      ref: 'User',
      default: null,
      required() {
        return !this.action?.startsWith('GITHUB_');
      },
    },
    action: { type: String, required: true },
    changes: { type: Mixed, default: null },
    requestId: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

activityLogSchema.index({ issue: 1, createdAt: -1 });
activityLogSchema.index({ project: 1, createdAt: -1 });

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
