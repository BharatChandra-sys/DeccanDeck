const PROBLEMS = {
  GITHUB_EMAIL_IN_USE:
    'You already have an account with this email. Log in with your password, then connect GitHub from your account.',
  GITHUB_EMAIL_MISSING: 'Verify your main email on GitHub first, then try again.',
  GITHUB_SIGN_IN_EXPIRED: 'That took too long, so the GitHub sign-in expired. Please try again.',
  GITHUB_CANCELLED: 'You cancelled on GitHub, so nothing was changed.',
  GITHUB_ALREADY_CONNECTED: 'This GitHub account is already connected to another DeccanDesk account.',
  GITHUB_OTHER_ACCOUNT:
    'You are signed in to a different GitHub account than the one connected here. Switch accounts on GitHub, or disconnect first.',
  UNAUTHENTICATED: 'You were logged out in the meantime. Please try connecting again.',
  RATE_LIMITED: 'Too many tries. Wait a few minutes and try again.',
};

export function GithubProblem({ code }) {
  if (!code) return null;
  return (
    <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-small">
      {Object.hasOwn(PROBLEMS, code)
        ? PROBLEMS[code]
        : 'Signing in with GitHub did not work. Please try again.'}
    </p>
  );
}
