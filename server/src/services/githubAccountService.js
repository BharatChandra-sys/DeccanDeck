import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { exchangeCode, readAccount, revokeToken } from './githubAppClient.js';

export const isGithubAppReady = Boolean(env.GITHUB_APP_CLIENT_ID);
const redirectUri = new URL('/api/auth/github/callback', env.CLIENT_URL).href;

const randomText = () => randomBytes(32).toString('base64url');

export function assertGithubAppReady() {
  if (!isGithubAppReady) {
    throw new AppError(404, 'GITHUB_APP_OFF', 'Connecting to GitHub is not set up on this server.');
  }
}

export function startSignIn() {
  assertGithubAppReady();
  const flow = { state: randomText(), verifier: randomText() };
  const url = new URL('https://github.com/login/oauth/authorize');
  url.search = new URLSearchParams({
    client_id: env.GITHUB_APP_CLIENT_ID,
    redirect_uri: redirectUri,
    state: flow.state,
    code_challenge: createHash('sha256').update(flow.verifier).digest('base64url'),
    code_challenge_method: 'S256',
  });
  return { url: url.href, flow };
}

const isSame = (a, b) => {
  const [left, right] = [Buffer.from(a), Buffer.from(b)];
  return left.length === right.length && timingSafeEqual(left, right);
};

export async function finishSignIn(flow, { code, state }) {
  if (!flow || !isSame(flow.state, state)) {
    throw new AppError(400, 'GITHUB_SIGN_IN_EXPIRED', 'This sign-in has expired. Please try again.');
  }
  const token = await exchangeCode({ code, verifier: flow.verifier, redirectUri });
  try {
    return await readAccount(token);
  } finally {
    await revokeToken(token).catch((err) => logger.warn({ err }, 'GitHub token was not revoked'));
  }
}

const connection = ({ id, login, repos }) => ({ id, login, repos, checkedAt: new Date() });

async function saveUser(user) {
  try {
    return await user.save();
  } catch (err) {
    if (err.code !== 11000) throw err;
    if (err.keyPattern?.email) throw accountExists();
    throw new AppError(
      409,
      'GITHUB_ALREADY_CONNECTED',
      'This GitHub account is connected to another DeccanDeck account.',
    );
  }
}

const accountExists = () =>
  new AppError(
    409,
    'GITHUB_EMAIL_IN_USE',
    'There is already an account with this email. Log in with your password, then connect GitHub.',
  );

export async function signInWithGithub(account) {
  const known = await User.findOne({ 'github.id': account.id });
  if (known) {
    known.github = connection(account);
    return saveUser(known);
  }
  if (!account.email) {
    throw new AppError(400, 'GITHUB_EMAIL_MISSING', 'Verify your main email on GitHub first.');
  }
  // Emails are not verified here, so a matching one does not prove it is the same person.
  if (await User.exists({ email: account.email })) throw accountExists();

  const name = (account.name?.trim() || account.login).slice(0, 80).trim();
  return saveUser(
    new User({
      name: name.length < 2 ? `${name} (GitHub)` : name,
      email: account.email,
      passwordHash: null,
      hasPassword: false,
      github: connection(account),
    }),
  );
}

export async function connectGithub(user, account) {
  if (user.github?.id && user.github.id !== account.id) {
    throw new AppError(
      409,
      'GITHUB_OTHER_ACCOUNT',
      'You are connected to a different GitHub account. Disconnect it first.',
    );
  }
  user.github = connection(account);
  return saveUser(user);
}

export async function disconnectGithub(user) {
  if (!user.hasPassword) {
    throw new AppError(
      409,
      'PASSWORD_NEEDED',
      'Set a password first. Without one you could not log in again.',
    );
  }
  user.github = undefined;
  return user.save();
}

export async function getConnection(userId) {
  if (!isGithubAppReady) return { isAvailable: false, login: null, repos: [] };
  const { github } = await User.findById(userId).select('+github.repos');
  return {
    isAvailable: true,
    login: github?.login ?? null,
    checkedAt: github?.checkedAt ?? null,
    repos: (github?.repos ?? []).map(({ name, isPrivate }) => ({ name, isPrivate })),
    installUrl: `https://github.com/apps/${env.GITHUB_APP_SLUG}/installations/new`,
  };
}
