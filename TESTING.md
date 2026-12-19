# Testing

```bash
cd server
npm test
```

There are **226 tests** in 16 files.

The last full run was on 19 December 2026, and all 226 passed.

Each test file starts its own database. On a computer with little free memory, run `npx vitest run --maxWorkers=2` so that they don't all start at once.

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

**Organisations** (`organisations.test.js`, 18 tests)
- An invite link lets in one person only, even if two use it at the same moment
- Expired and cancelled links are refused, and the link is never stored
- Outsiders get a 404 for the organisation and its projects, also if they know the address
- Only the owner can choose admins, and there is always exactly one owner
- A removed person loses every project at once. If any part fails, nothing changes

**Losing access during a request** (`lostAccess.test.js`, 19 tests)
- Someone is removed or made a viewer after their request passed the first check, but before it is saved. Reporting, editing and moving issues, and writing, editing and deleting comments are all refused, and nothing is saved
- The same for a project or issue that was just archived, and for an admin who just lost that role in the organisation
- Twelve comments sent at the same moment are all saved

**Issues** (`issues.test.js`, 32 tests)
- Every status change that isn't allowed is refused
- Only the right person can start, resolve, close or reopen
- If the history record can't be saved, the change isn't saved either
- Two people editing the same version: only one succeeds

**Comments** (`comments.test.js`, 20 tests)
- Outsiders can't read or post
- Archived issues can be read but not commented on

**Home, notifications, labels, search and reports** (`workspace.test.js`, 21 tests)
- Search and lists never show anything from a project you aren't in
- Notifications go to the right people, and never to the person who made the change
- A comment can only be edited by its author, and every earlier version is kept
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

**Backups and log files** (`backup.test.js`, 7 tests, and `logFile.test.js`, 2 tests)
- A restored database has every record, with the same IDs and dates
- Damaged or incomplete files are recognised
- A restore never overwrites existing data

**Reading the log** (`logReader.test.js`, 5 tests)
- Errors, slow requests, one request and one person can be found
- An invalid field is logged by name, never with what was typed

**Serving the built app** (`serveClient.test.js`, 2 tests)
- Page addresses load the app, and unknown API addresses still give a JSON error

## The frontend

It has no automated tests in this repository. On 17 December 2026, version 1.0.0 was run in Chrome by a script with four people, one for each role. They created a project, reported and moved issues, commented, searched and used the board. It was also checked at phone width and in dark mode.

On 19 December 2026, all 25 pages of version 1.1.0 were opened in Chrome at 1280 and 360 pixels wide, in light and dark mode. Creating projects, labels, members, issues and comments, archiving and restoring, notifications, search and the account pages were tried as well. The colours were changed after that, and only the main pages were looked at again.

The live site was then checked on the same day: registering, creating a project, reporting an issue, moving it, commenting, reports, search and logging out all worked, and skipping a step was refused.

Organisations (version 1.3.0) were tried in Chrome on the same day with two people on a temporary database. One created an organisation and an invite link. The other registered through the link and created a project. The owner managed it, then removed them, and after that they could no longer open the project. The people, invites and settings pages were also opened at phone width. The same steps passed on the live site with version 1.3.1.

## Bugs found by testing

| Bug | How it was found | Fix |
|---|---|---|
| A copied token still worked after logout | Checking a Code0 review | Each user has a session version that is compared on every request |
| A deleted user could still create a project | Extending a test written by Code0 | Every route looks the user up |
| The activity page didn't update after an issue changed | Running the site in Chrome | The page now reloads its data after a change |
| An account made through GitHub, without a password, could have accepted a placeholder password | Reviewing the new sign-in code | Password login is refused until a password is set, with a test for it |
| On a slow connection, a project could be created outside its organisation | Trying version 1.3.0 on the live site | The form waits until the list of organisations has loaded |
| Someone removed from a project while their request was being handled could still have it saved | A review of the code before submission | Access is checked again inside the transaction, with tests for each kind of change |

## Not tested yet

- Signing in with a real GitHub account and importing from a real private repository
- Restoring a backup into Atlas itself. A backup of the real Atlas database was restored into a temporary database on another computer
- The optional Docker setup
- Losing the database while a request is running
- Dragging cards on the board in version 1.1.0
- Many people using it at the same time
- Browsers other than Chrome
