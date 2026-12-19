import mongoose from 'mongoose';

const organisationSchema = new mongoose.Schema(
  { name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 } },
  { timestamps: true },
);

export const Organisation = mongoose.model('Organisation', organisationSchema);
