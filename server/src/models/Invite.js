import mongoose from 'mongoose';

const { ObjectId } = mongoose.Schema.Types;

const inviteSchema = new mongoose.Schema(
  {
    organisation: { type: ObjectId, ref: 'Organisation', required: true },
    role: { type: String, enum: ['admin', 'employee', 'guest'], required: true },
    title: { type: String, trim: true, default: '', maxlength: 60 },
    createdBy: { type: ObjectId, ref: 'User', required: true },
    // Only a hash is kept, so the link cannot be read back from the database.
    tokenHash: { type: String, required: true, unique: true, select: false },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

inviteSchema.index({ organisation: 1, createdAt: -1 });
inviteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Invite = mongoose.model('Invite', inviteSchema);
