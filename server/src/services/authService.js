import bcrypt from 'bcrypt';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const BCRYPT_ROUNDS = 12;

// Compared against when the email is unknown, so response time does not reveal it.
const DUMMY_HASH = bcrypt.hashSync('unused-placeholder', BCRYPT_ROUNDS);

export function toPublicUser(user) {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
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
  if (!user || !matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password.');
  }
  return user;
}

export function findSessionUser({ userId, sessionVersion }) {
  return User.findOne({ _id: userId, sessionVersion });
}

export async function revokeSessions({ userId, sessionVersion }) {
  await User.updateOne({ _id: userId, sessionVersion }, { $inc: { sessionVersion: 1 } });
}
