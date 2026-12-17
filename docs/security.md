# Security

What DeccanDesk protects against, and what it doesn't.

## Passwords

Hashed with bcrypt, cost 12. The hash is left out of database reads unless the code asks for it, and it is never sent in a response.

A password needs at least 8 characters, with a letter and a number. The upper limit is 72 bytes because bcrypt ignores everything after that.

## Login session

Logging in sets a cookie holding a signed token that lasts one hour. Page scripts can't read it, and in production it is only sent over HTTPS.

Each user has a session version, and the token carries a copy of it. Every request compares the two. Logging out raises the number, so old tokens stop working straight away, even if someone copied one. This also means logging out on one device logs you out on all of them.

## Requests from other sites

A different website could try to send a request using your cookie. Two things stop that: the cookie is `SameSite=Strict`, and every request that changes something must have the header `X-Requested-With: DeccanDesk`. Another site can't add that header unless our CORS settings allow it, and they only allow `CLIENT_URL`.

## Who can do what

| Action | Owner | Member | Anyone else |
|---|---|---|---|
| View project | Yes | Yes | 404 |
| Edit or archive | Yes | 403 | 404 |
| Add or remove members | Yes | 403 | 404 |

Inside a project:

| Action | Who |
|---|---|
| Report, edit, assign, triage, comment | Any member |
| Start work, resolve | Assignee or owner |
| Close, reopen (with a reason) | Reporter or owner |
| Archive an issue | Owner |

Outsiders get a 404 and not a 403, because a 403 would confirm that the project exists.

## Other checks

- Unknown fields are rejected, so you can't send your own `owner` when creating a project.
- Login allows 10 failed tries in 15 minutes per IP address. Registration allows 20 requests.
- A wrong password and an unknown email give the same error.
- Request bodies over 100 KB are refused.
- If something unexpected breaks, the user sees a general message and a request ID. The real error stays in the server log.
- Passwords, tokens and cookies are not logged.

## Known gaps

- Registering tells you if an email already has an account.
- The login limit is per IP address, so someone using many addresses gets around it.
- The counters are kept in memory. They reset when the server restarts.
- There is no password reset or email verification.
- If the server runs behind a proxy, `TRUST_PROXY_HOPS` has to be set correctly. Otherwise all users share one login limit.
