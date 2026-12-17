# Testing

```bash
cd server
npm test
```

Last run on 17 December 2026: **102 tests, all passing**.

They send real HTTP requests to the app and use a real but temporary MongoDB. Most of them check that the wrong thing gets refused, because that's where a tracker with private projects can go badly wrong.

## What is covered

**Server basics** (`foundation.test.js`, 11 tests)
- 503 when the database is down
- Errors don't leak internal details
- Passwords are hidden in logs
- A failed transaction saves nothing

**Accounts** (`auth.test.js`, 21 tests)
- Bad emails and weak passwords are refused
- Two people registering the same email at the same moment: only one gets it
- Expired, fake and unsigned tokens are refused
- A copied token stops working after logout
- A deleted user is locked out everywhere
- Too many failed logins are blocked

**Projects** (`projects.test.js`, 16 tests)
- An outsider gets a 404 on every project route
- A member can't do owner things
- The owner can't be removed
- Two saves at once don't overwrite each other
- Archived projects can't be changed

**Issues** (`issues.test.js`, 32 tests)
- Every status change that isn't allowed is refused
- Only the right person can start, resolve, close or reopen
- If the history record can't be saved, the change isn't saved either
- Two people editing the same version: only one succeeds
- Removing a member unassigns their open issues

**Comments** (`comments.test.js`, 20 tests)
- Outsiders can't read or post
- Archived issues can be read but not commented on

**Serving the built app** (`serveClient.test.js`, 2 tests)
- Page addresses load the app, and unknown API addresses still give a JSON error

## The frontend

It has no automated tests in this repo. On 17 December 2026 the whole app was run in Chrome by a script with three users: register, create a project, add a member, report and move issues, comment, hit an editing conflict, search and filter, open lists from the dashboard, drag issues on the board, switch theme, log out and back in, and archive. Everything worked. It was also checked at phone width in dark mode.

An earlier run, from before the new layout and the board were added, was repeated in production mode against a real MongoDB Atlas cluster, and everything worked there too. It used a temporary database that was deleted afterwards.

## Not tested yet

- A real host with HTTPS. Production mode was only tried on one computer
- Losing the database while a request is running
- Backup and restore
- Browsers other than Chrome
