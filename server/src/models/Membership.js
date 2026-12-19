import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

export const ORGANISATION_ROLES = ['owner', 'admin', 'employee', 'guest'];

const membershipSchema = new mongoose.Schema(
  {
    organisation: { type: ObjectId, ref: 'Organisation', required: true, immutable: true },
    user: { type: ObjectId, ref: 'User', required: true, immutable: true },
    role: { type: String, enum: ORGANISATION_ROLES, required: true },
    // What the person does, such as Tester. It gives no permissions.
    title: { type: String, trim: true, default: '', maxlength: 60 },
  },
  { timestamps: true, optimisticConcurrency: true },
);

membershipSchema.index({ organisation: 1, user: 1 }, { unique: true });
membershipSchema.index({ user: 1 });

export const Membership = mongoose.model('Membership', membershipSchema);
