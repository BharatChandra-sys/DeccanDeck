import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

// members includes everyone. Someone who is not the owner, an admin or a viewer is a normal member.
const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    owner: { type: ObjectId, ref: 'User', required: true, immutable: true },
    members: [{ type: ObjectId, ref: 'User' }],
    admins: [{ type: ObjectId, ref: 'User' }],
    viewers: [{ type: ObjectId, ref: 'User' }],
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true, optimisticConcurrency: true },
);

projectSchema.index({ members: 1, createdAt: -1 });

export const Project = mongoose.model('Project', projectSchema);
