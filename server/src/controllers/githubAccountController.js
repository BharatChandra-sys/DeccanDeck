import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { findSessionUser, toPublicUser } from '../services/authService.js';
import * as githubAccountService from '../services/githubAccountService.js';
import { AppError } from '../utils/AppError.js';
import { setAuthCookie } from '../utils/authToken.js';
import { saveFlow, takeFlow } from '../utils/githubFlow.js';
import { callbackSchema } from '../validators/githubValidators.js';

const CONNECT_PAGE = '/account/github';

export function startSignIn(req, res) {
  const { url, flow } = githubAccountService.startSignIn();
  saveFlow(res, flow);
  res.json({ success: true, data: { url } });
}

export function startConnecting(req, res) {
  const { url, flow } = githubAccountService.startSignIn();
  saveFlow(res, { ...flow, userId: req.userId, sessionVersion: req.user.sessionVersion });
  res.json({ success: true, data: { url } });
}

async function finish(flow, query) {
  const input = callbackSchema.safeParse(query);
  if (!input.success) {
    const code = query.error === 'access_denied' ? 'GITHUB_CANCELLED' : 'GITHUB_SIGN_IN_FAILED';
    throw new AppError(400, code, 'The GitHub sign-in did not finish.');
  }
  const account = await githubAccountService.finishSignIn(flow, input.data);
  if (!flow.userId) return githubAccountService.signInWithGithub(account);

  const user = await findSessionUser(flow);
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Please sign in to continue.');
  return githubAccountService.connectGithub(user, account);
}

// The browser arrives here straight from GitHub, so the answer is always a page and never JSON.
export async function callback(req, res) {
  const flow = takeFlow(req, res);
  const goTo = (path) => res.redirect(new URL(path, env.CLIENT_URL).href);
  try {
    const user = await finish(flow, req.query);
    if (flow.userId) return goTo(`${CONNECT_PAGE}?result=connected`);
    setAuthCookie(res, user);
    return goTo('/home');
  } catch (err) {
    const code = err instanceof AppError ? err.code : 'GITHUB_SIGN_IN_FAILED';
    logger.warn({ err, requestId: req.id, errorCode: code }, 'GitHub sign-in failed');
    return goTo(`${flow?.userId ? CONNECT_PAGE : '/login'}?problem=${code}`);
  }
}

export async function getConnection(req, res) {
  const connection = await githubAccountService.getConnection(req.userId);
  res.json({ success: true, data: { connection } });
}

export async function disconnect(req, res) {
  const user = await githubAccountService.disconnectGithub(req.user);
  res.json({ success: true, data: { user: toPublicUser(user) } });
}
