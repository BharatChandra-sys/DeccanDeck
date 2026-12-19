import mongoose from 'mongoose';

const githubRepoSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    name: { type: String, required: true },
    isPrivate: { type: Boolean, required: true },
    installation: { type: Number, required: true },
  },
  { _id: false },
);

const githubSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true },
    login: { type: String, required: true },
    repos: { type: [githubRepoSchema], select: false },
    checkedAt: { type: Date, required: true },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    // Empty for people who only sign in with GitHub.
    passwordHash: { type: String, default: null, select: false },
    hasPassword: { type: Boolean, default: true },
    github: { type: githubSchema, default: undefined },
    sessionVersion: { type: Number, required: true, default: 0 },
  },
  { timestamps: true },
);

userSchema.index(
  { 'github.id': 1 },
  { unique: true, partialFilterExpression: { 'github.id': { $exists: true } } },
);

export const User = mongoose.model('User', userSchema);
