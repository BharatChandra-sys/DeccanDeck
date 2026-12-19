import bcrypt from 'bcrypt';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const BCRYPT_ROUNDS = 12;

// Compared against when the email is unknown, so response time does not reveal it.
const DUMMY_HASH = bcrypt.hashSync('unused-placeholder', BCRYPT_ROUNDS);

export function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    hasPassword: user.hasPassword,
    githubLogin: user.github?.login ?? null,
    createdAt: user.createdAt,
  };
}

export async function registerUser({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  try {
    return await User.create({ name, email, passwordHash });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists.');
    }
    throw err;
  }
}

export async function authenticateUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user?.hasPassword || !matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.');
  }
  return user;
}

export async function updateProfile(user, { name }) {
  user.name = name;
  return user.save();
}

// Raising the session version signs out every other device.
export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (user.hasPassword && !(await bcrypt.compare(currentPassword ?? '', user.passwordHash))) {
    throw new AppError(400, 'WRONG_PASSWORD', 'Your current password is not correct.');
  }
  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.hasPassword = true;
  user.sessionVersion += 1;
  return user.save();
}

export function findSessionUser({ userId, sessionVersion }) {
  return User.findOne({ _id: userId, sessionVersion });
}

export async function revokeSessions({ userId, sessionVersion }) {
  await User.updateOne({ _id: userId, sessionVersion }, { $inc: { sessionVersion: 1 } });
}
