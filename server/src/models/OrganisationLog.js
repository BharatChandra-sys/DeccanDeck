import mongoose from 'mongoose';

const { ObjectId, Mixed } = mongoose.Schema.Types;

const organisationLogSchema = new mongoose.Schema(
  {
    organisation: { type: ObjectId, ref: 'Organisation', required: true },
    actor: { type: ObjectId, ref: 'User', required: true },
    // Who it was done to, if it was about a person.
    person: { type: ObjectId, ref: 'User', default: null },
    action: { type: String, required: true },
    changes: { type: Mixed, default: null },
    requestId: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

organisationLogSchema.index({ organisation: 1, createdAt: -1 });

export const OrganisationLog = mongoose.model('OrganisationLog', organisationLogSchema);
