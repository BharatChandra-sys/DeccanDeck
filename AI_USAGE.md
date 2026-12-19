# How Code0 was used

Two AI tools were used on this project:

- **Claude Code** wrote most of the code, the tests and the first draft of these documents, working from my requirements.
- **Code0** (CodeZero), a VS Code extension, was used to review that code.

## 1. Reviewing the login code with Code0

**What I asked:** explain how a logged-in request is checked, list real security problems, find missing tests, and write the most useful missing one. I told it not to edit any files.

**What it said, and what happened when each point was checked:**

| Code0 said | Checked | Decision |
|---|---|---|
| A short `JWT_SECRET` is accepted | Wrong. The server won't start with fewer than 32 characters | Rejected |
| Tokens survive a password change | There was no password change feature at that time | Doesn't apply |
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

## 3. Reviewing the server before release with Code0

Done on 19 December 2026.

**What I asked:**

> Act as a senior security and reliability engineer. Review the entire codebase for production-readiness gaps that are commonly missed during rapid prototyping. [...] List every missing safeguard with the exact file path and line number, and propose a plan to fix them before writing code.

I asked it to check five areas: request limits, login and permission checks, input validation, errors and timeouts, and database safety.

**What it produced:** a list of problems with file names, line numbers and a severity for each. Its summary said 28 issues, but the list itself has 34. It did not change any code.

**True, and fixed:**

| Code0 said | What was done |
|---|---|
| Most of the API has no request limit | Each logged-in person can now make 300 reads and 120 changes a minute. Without a login, the limit is per network address |
| Database queries have no time limit | A query is stopped after 10 seconds, and a connection that stays silent for 30 seconds is closed |
| Unread notifications have no index | Added |

**Wrong, and rejected:**

| Code0 said | What the code does |
|---|---|
| Old sessions stay valid after a password change | Changing the password raises the user's session version, and every request checks it |
| A deleted user can keep using an old token | The user is looked up on every request |
| A search like `(a+)+$` can freeze the server | Special characters are escaped first, so the search text is never run as a pattern |
| A weak `JWT_SECRET` could be deployed | The server doesn't start with fewer than 32 characters. Code0 said so itself in the same point |
| Loading members may expose password hashes | The hash is left out of every query unless the code asks for it |
| A failed GitHub import leaves inconsistent data | An import is saved in one transaction, so it is saved completely or not at all. A unique index stops the same issue being imported twice |
| Issue and comment text could run as HTML | React shows it as plain text, and nothing in the frontend inserts raw HTML |

**True, but left as it is:**

| Code0 said | Reason |
|---|---|
| `/api/about` is public | The login page uses it to decide whether to show the GitHub button. It only returns that and the version number |
| Logout doesn't need a login | It can only end the session of the person sending it |
| An index for archived issues is missing | The existing index on project and status already narrows the search, and few issues are archived |
| No protection against a request sent twice, no circuit breaker for GitHub, no text index | Too much for a project of this size. The first one is listed as a known limitation in the README |

**One more problem, found while fixing these:** failed logins were counted per network address. A whole class on one Wi-Fi network could have been locked out by a few wrong passwords. They are now counted per account and address, with 10 tries for an account and 100 for an address in 15 minutes. Code0 didn't report this one.

**The tests:** two were added in `server/tests/rateLimit.test.js`. One checks that a person who floods the API is stopped while others can carry on. The other checks that failed logins on one account don't block a different account on the same network.

**What to take from it:** Code0 was good at pointing to areas that had been forgotten. It was not reliable about how serious they were, or whether the problem was there at all. It didn't connect the files with each other: it reported the password problem without reading the code that changes the password. Every point had to be checked before acting on it.

The checking and the fixes were done with Claude Code.

## Summary

| | Code0 helped with | Result |
|---|---|---|
| 1 | Reviewing the login code | Two security bugs fixed, three tests added |
| 2 | Building comments | A working feature with 20 tests, cleaned up after review |
| 3 | Reviewing the server | Three gaps closed, two tests added |
