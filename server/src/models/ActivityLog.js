import mongoose from 'mongoose';

const { ObjectId, Mixed } = mongoose.Schema.Types;

const activityLogSchema = new mongoose.Schema(
  {
    project: { type: ObjectId, ref: 'Project', required: true },
    issue: { type: ObjectId, ref: 'Issue', required: true },
    // Changes that came from GitHub have no DeccanDesk user behind them.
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

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
