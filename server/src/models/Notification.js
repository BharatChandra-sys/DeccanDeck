import mongoose from 'mongoose';

const { ObjectId, Mixed } = mongoose.Schema.Types;
const KEEP_SECONDS = 90 * 24 * 60 * 60;

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: ObjectId, ref: 'User', required: true },
    actor: { type: ObjectId, ref: 'User', default: null },
    project: { type: ObjectId, ref: 'Project', required: true },
    issue: { type: ObjectId, ref: 'Issue', default: null },
    type: { type: String, required: true },
    details: { type: Mixed, default: null },
    readAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, readAt: 1, createdAt: -1 });
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: KEEP_SECONDS });

export const Notification = mongoose.model('Notification', notificationSchema);
