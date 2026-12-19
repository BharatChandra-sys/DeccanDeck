import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

export const MAX_LABELS = 30;
export const LABEL_COLORS = ['gray', 'red', 'orange', 'green', 'teal', 'blue', 'purple', 'pink'];

const labelSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 30 },
  color: { type: String, enum: LABEL_COLORS, required: true },
});

// members includes everyone. Someone who is not the owner, an admin or a viewer is a normal member.
const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    // Changes only when the owner leaves the organisation.
    owner: { type: ObjectId, ref: 'User', required: true },
    // Empty for a project that belongs to a person and not to an organisation.
    organisation: { type: ObjectId, ref: 'Organisation', default: null, immutable: true },
    members: [{ type: ObjectId, ref: 'User' }],
    admins: [{ type: ObjectId, ref: 'User' }],
    viewers: [{ type: ObjectId, ref: 'User' }],
    labels: [labelSchema],
    archivedAt: { type: Date, default: null },
  },
  { timestamps: true, optimisticConcurrency: true },
);

projectSchema.index({ members: 1, createdAt: -1 });
projectSchema.index({ organisation: 1, createdAt: -1 });

export const Project = mongoose.model('Project', projectSchema);
