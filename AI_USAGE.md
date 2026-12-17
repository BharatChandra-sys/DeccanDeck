# How AI was used

Two AI tools were used on this project:

- **Claude Code** wrote most of the code, the tests and the first draft of these documents, working from my requirements.
- **Code0** (CodeZero), a VS Code extension, was used to review that code.

## 1. Reviewing the login code with Code0

**What I asked:** explain how a logged-in request is checked, list real security problems, find missing tests, and write the most useful missing one. I told it not to edit any files.

**What it said, and what happened when each point was checked:**

| Code0 said | Checked | Decision |
|---|---|---|
| A short `JWT_SECRET` is accepted | Wrong. The server won't start with fewer than 32 characters | Rejected |
| Tokens survive a password change | There is no password change feature | Doesn't apply |
| A token still works after logout | **True.** A copied token was used after logging out, and it worked | Fixed |
| `/me` needs a rate limit because tokens can be guessed | Not realistic. The tokens are signed with a long secret | Rejected |
| Deleted users are already handled | **Wrong.** Only `/me` checked. A deleted user could still create a project | Fixed |
| Add a second CSRF token | Its code still accepted the old header, so it added no protection | Rejected |

**What changed:** each user now has a session version that is checked on every request. Logging out raises it, which makes old tokens useless. Deleted users are refused on every route.

**The test:** Code0's test passed as written, but it only tried `/me`, so it would have missed the deleted user bug. It was extended to try creating a project too. Two logout tests were added. All 48 tests passed afterwards.

**What to take from it:** the most useful result came from a point Code0 had marked as "not a problem". Its answer was a good list of things to check, not a list of facts.

The checking in the table was done with Claude Code, by running each claim against the code.

## 2. Building comments with Code0

**What I asked:** build the comments feature (model, validation, service, controller, routes and tests) by following the style of the existing code. I gave it the exact rules and told it not to commit.

**What it produced:** a working module with 20 tests. Its first run had 2 failures. One was a mistake in its own test. The other was a missing author name, which it fixed on the third try by loading the comment again, without finding out why it happened.

**What the review found:**

| Found | What was done |
|---|---|
| The author name was missing because `author` is marked immutable, so Mongoose ignored the new value | Replaced its workaround with Mongoose's `populate` |
| All six files had a hidden character at the start, added by the way it wrote them | Removed |
| It checked for an archived project twice | Removed the second check |

Its 20 tests were kept. All 99 server tests passed after the cleanup, which was done with Claude Code.

**What to take from it:** the tests were already passing before the review. They showed that it worked, not that the code was clean.

## Next

More Code0 work will be added here after it has been done.
