# Security

What DeccanDesk protects against, and what it doesn't.

## Passwords

Hashed with bcrypt, cost 12. The hash is left out of database reads unless the code asks for it, and it is never sent in a response.

A password needs at least 8 characters, with a letter and a number. The upper limit is 72 bytes because bcrypt ignores everything after that.

## Login session

Logging in sets a cookie holding a signed token that lasts one hour. Page scripts can't read it, and in production it is only sent over HTTPS.

Each user has a session version, and the token carries a copy of it. Every request compares the two. Logging out raises the number, so old tokens stop working straight away, even if someone copied one. This also means logging out on one device logs you out on all of them. Changing your password logs out every other device.

## Requests from other sites

A different website could try to send a request using your cookie. Two things stop that: the cookie is `SameSite=Strict`, and every request that changes something must have the header `X-Requested-With: DeccanDesk`. Another site can't add that header unless our CORS settings allow it, and they only allow `CLIENT_URL`.

## Signing in with GitHub

- The sign-in can only be finished in the browser that started it, within 10 minutes.
- An account is recognised by its GitHub ID. If the email already belongs to a DeccanDesk account, you have to log in with your password before you can connect GitHub. Otherwise someone could take over an account through a matching email.
- GitHub's sign-in token is used once, then given back to GitHub. It is never stored.
- The GitHub App can only read. It asks for issues, basic repository details and the email address.
- Before someone searches or imports from a private repository, the server asks GitHub whether they still have access.
- After an import, everyone in the project can read those issues, even without access on GitHub.

## Who can do what

| Action | Owner | Admin | Member | Viewer |
|---|---|---|---|---|
| Read issues, comments, reports and activity | Yes | Yes | Yes | Yes |
| Report, edit, assign, triage and comment | Yes | Yes | Yes | No |
| Start or resolve an issue | Yes | Yes | If assigned to them | No |
| Close or reopen an issue | Yes | Yes | If they reported it | No |
| Edit a comment | Own | Own | Own | No |
| Delete a comment | Any | Any | Own | No |
| Archive or restore an issue | Yes | Yes | No | No |
| Import from GitHub, manage labels, edit the project | Yes | Yes | No | No |
| Add, change or remove members and viewers | Yes | Yes | No | No |
| Choose or remove admins | Yes | No | No | No |
| Archive or restore the project | Yes | No | No | No |

Someone whose role is too low gets a 403. Someone outside the project gets a 404, because a 403 would confirm that the project exists.

The website hides buttons you can't use, but the server makes the decision.

## Request limits

| What | Limit |
|---|---|
| Reading | 300 requests a minute per person |
| Creating, changing, deleting | 120 requests a minute per person |
| Failed logins | 10 in 15 minutes for one account from one network address, and 100 for the address |
| Registration | 60 in 15 minutes per address |
| Starting and finishing a GitHub sign-in | 40 requests in 15 minutes per address |
| Searching and importing from GitHub | 30 in 10 minutes per person |

Without a login, the first two limits are counted per network address.

## Other checks

- Unknown fields are rejected, so you can't send your own `owner` when creating a project.
- Search text is escaped, so it can't be used as a pattern or a database command.
- Text people write is shown as plain text, never as HTML.
- A database query is stopped after 10 seconds.
- A wrong password and an unknown email give the same error.
- Request bodies over 100 KB are refused.
- If something unexpected breaks, the user sees a general message and a request ID. The real error stays in the server log.
- Passwords, tokens and cookies are not logged.

## Known gaps

- Registering tells you if an email already has an account.
- Someone using many network addresses can get around the login limit.
- The counters are kept in memory. They reset when the server restarts.
- There is no password reset.
- Emails are not verified. Someone could register with another person's address, and would get into a project if its owner adds that address. Check with the person before you add them.
- Backup files are not encrypted. They contain names, emails and password hashes, so keep them private.
- If the server runs behind a proxy, `TRUST_PROXY_HOPS` has to be set correctly. Otherwise all users share one login limit.
