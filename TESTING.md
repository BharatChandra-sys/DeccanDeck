# Testing

```bash
cd server
npm test
```

There are **182 tests** in 13 files.

The last full run was on 19 December 2026: 181 passed and 1 failed. The failing test checks that the word "password" never appears in a response, and it was set off by the new `hasPassword` field, which only says whether an account has a password. The test was corrected to allow that one field, and its file was run again: all 21 tests passed.

The tests send real HTTP requests to the app and use a real but temporary MongoDB. Most of them check that the wrong thing is refused, because that is where an app with private projects can go badly wrong.

GitHub is simulated in the tests, so they don't need an internet connection to GitHub or an account.

## What is covered

**Server basics** (`foundation.test.js`, 11 tests)
- The API answers 503 when the database is down
- Errors don't leak internal details
- Passwords are hidden in logs
- A failed transaction saves nothing

**Accounts** (`auth.test.js`, 21 tests)
- Bad emails and weak passwords are refused
- Two people registering the same email at the same moment: only one gets it
- Expired, fake and unsigned tokens are refused
- A copied token stops working after logout
- A deleted user is locked out everywhere

**Request limits** (`rateLimit.test.js`, 2 tests)
- One person flooding the API is stopped, and others can carry on
- Failed logins on one account don't block another account on the same network

**Projects** (`projects.test.js`, 16 tests)
- An outsider gets a 404 on every project route
- The owner can't be removed
- Two saves at once don't overwrite each other
- Archived projects can't be changed

**Roles** (`roles.test.js`, 15 tests)
- A viewer can read everything and change nothing
- Only the owner can choose or remove admins
- A role change takes effect at once
- An issue can't be assigned to a viewer, even if their role changes at the same moment

**Issues** (`issues.test.js`, 32 tests)
- Every status change that isn't allowed is refused
- Only the right person can start, resolve, close or reopen
- If the history record can't be saved, the change isn't saved either
- Two people editing the same version: only one succeeds

**Comments** (`comments.test.js`, 20 tests)
- Outsiders can't read or post
- Archived issues can be read but not commented on

**Home, notifications, labels, search and reports** (`workspace.test.js`, 20 tests)
- Search and lists never show anything from a project you aren't in
- Notifications go to the right people, and never to the person who made the change
- A comment can only be edited by its author
- Changing the password logs out every other device

**Importing from GitHub** (`github.test.js`, 19 tests)
- The same issue is never imported twice
- If one part of an import fails, nothing is saved
- Text the team has edited is kept when GitHub changes
- Updates continue from the same point after GitHub was down

**GitHub sign-in and private repositories** (`githubApp.test.js`, 16 tests)
- An existing account can't be taken over through a matching email
- A sign-in can't be reused or finished in another browser
- Someone who loses access on GitHub can no longer import from that repository

**Backups and log files** (`backup.test.js`, 6 tests, and `logFile.test.js`, 2 tests)
- A restored database has every record, with the same IDs and dates
- Damaged or incomplete files are recognised
- A restore never overwrites existing data

**Serving the built app** (`serveClient.test.js`, 2 tests)
- Page addresses load the app, and unknown API addresses still give a JSON error

## The frontend

It has no automated tests in this repository. On 17 December 2026, version 1.0.0 was run in Chrome by a script with four people, one for each role. They created a project, reported and moved issues, commented, searched and used the board. It was also checked at phone width and in dark mode.

On 19 December 2026, all 25 pages of version 1.1.0 were opened in Chrome at 1280 and 360 pixels wide, in light and dark mode. Creating projects, labels, members, issues and comments, archiving and restoring, notifications, search and the account pages were tried as well. The colours were changed after that, and only the main pages were looked at again.

The live site was then checked on the same day: registering, creating a project, reporting an issue, moving it, commenting, reports, search and logging out all worked, and skipping a step was refused.

## Bugs found by testing

| Bug | How it was found | Fix |
|---|---|---|
| A copied token still worked after logout | Checking a Code0 review | Each user has a session version that is compared on every request |
| A deleted user could still create a project | Extending a test written by Code0 | Every route looks the user up |
| The activity page didn't update after an issue changed | Running the site in Chrome | The page now reloads its data after a change |
| An account made through GitHub, without a password, could have accepted a placeholder password | Reviewing the new sign-in code | Password login is refused until a password is set, with a test for it |

## Not tested yet

- Signing in with a real GitHub account and importing from a real private repository
- Restoring a backup of the real Atlas database
- Losing the database while a request is running
- Dragging cards on the board in version 1.1.0
- Many people using it at the same time
- Browsers other than Chrome
