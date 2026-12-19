# How DeccanDeck is put together

A React app, one Express server and one MongoDB database. I didn't split it into services because a project this size doesn't need it.

Online, the website is on Vercel and the server is on Render:

```mermaid
%%{init: {"theme": "neutral"}}%%
flowchart LR
    browser[Browser] --> site[React website on Vercel]
    site -->|/api requests| api[Express server on Render]
    api --> db[(MongoDB Atlas)]
```

[Diagrams](diagrams.md) shows the classes, issue states and the most important requests step by step.

The browser only ever talks to the Vercel address. That matters for the login cookie, which is `SameSite=Strict` and would not be sent to a different site.

## What happens to a request

Take adding a member, `POST /api/projects/:projectId/members`:

1. `requestContext` gives the request an ID. The same ID goes in the log and in the response.
2. The security headers, CORS, JSON body and cookies are handled.
3. `apiRateLimit` stops anyone who sends too many requests, and `csrfProtection` checks for our custom header.
4. `requireDatabase` stops here with a 503 if MongoDB is down.
5. `requireAuth` works out who is logged in.
6. `projectAccess` checks that they are in the project, that their role allows it, and that it isn't archived.
7. The controller validates the body and calls the service.
8. The service applies the rules and saves.

If anything fails on the way, it ends up in `errorHandler`, which is the only place that writes error responses.

## Folders

Everything is in `server/src`.

| Folder | What's in it |
|---|---|
| `routes` | URLs and which checks run before them |
| `middleware` | Login, permission, CSRF, rate limit and error handling |
| `controllers` | Read the request, send the response |
| `services` | The actual rules, such as "the owner can't be removed" |
| `models` | Mongoose schemas |
| `validators` | Zod schemas for what a request may contain |
| `config` | Environment variables, logger, database connection |
| `utils` | Small shared pieces, such as the error class and the login token code |

The scripts for backups and for setting up GitHub are in `server/scripts`.

When something behaves wrongly, the service is usually the place to look first.

## Database

| Collection | What it holds |
|---|---|
| `User` | Name, email (unique), password hash, session version, connected GitHub account |
| `Organisation` | Name |
| `Membership` | Which person is in which organisation, their role and job title |
| `Invite` | Organisation, role, hash of the link, when it ends |
| `OrganisationLog` | Who joined, left, was invited or got another role, and who did it |
| `Project` | Name, description, organisation (if it has one), owner, members, admins, viewers, labels, archived date |
| `Issue` | Title, description, project, reporter, assignee, severity, priority, status, labels, due date, version, where it came from on GitHub |
| `Comment` | Issue, author, text, when it was edited, up to 50 earlier versions |
| `ActivityLog` | Project, issue, who did it, what changed, request ID |
| `Notification` | Who it is for, who caused it, what happened, when it was read. Deleted after 90 days |
| `GithubRepo` | Which repositories a project follows, and how far it has read their changes |

## Decisions worth explaining

**Roles belong to a project.** There is no administrator for the whole site, because one stolen password would then open every team's projects. The project stores its owner, its admins and its viewers. Anyone else in `members` is an ordinary member.

**Organisations sit above projects.** The organisation role decides who manages people, and the project role decides what someone does in one project. The owner and admins of an organisation are checked on every request and not copied into each project, so taking the role away works at once.

**A project doesn't need an organisation.** Someone working alone, or with one or two friends, can still start with a project and nothing else.

**Two people saving at once.** Each issue and project has a version number. If it changed after you loaded it, your save fails with a 409 instead of wiping out the other person's change.

**Losing access counts at once.** Saving an issue or comment also writes to its project, and removing a member does too. MongoDB doesn't let two transactions change the same record at once, so one of them has to start again and sees the new situation. The price is that writes in one project wait for each other, which is fine for teams of this size.

**History is saved with the change.** An issue and its history record are written in one transaction, so there is never a change without a record of it.

**Edited comments keep their old text.** Everyone in the project can read the earlier versions. A deleted comment is really removed, because it may hold something that should never have been posted, but the history shows who deleted it and whose it was.

**Archive, not delete.** An archived project or issue can still be read, but not changed. It can be restored later.

**GitHub is only read.** Issues are copied into DeccanDeck, and later changes to their text are copied too. If the team has edited the text here, their version is kept. The status is never changed by GitHub, because that is the team's decision.

**Asking GitHub for changes.** DeccanDeck checks while someone has the project open, at most once every 10 minutes for each repository. GitHub could also tell us about changes, but that needs a public address and wouldn't work on a developer's computer.

**Backups are made by the server.** It uses the database connection it already has, so no extra program has to be installed.

**Indexes are created on startup.** The unique email rule depends on an index, so the server creates it each time it connects.

## Frontend

Everything is in `client/src`. Each folder in `features` holds the pages for one part of the app, and the `*Queries.js` file next to them holds its API calls. `services/api.js` is the only place that calls `fetch`.

The frontend hides buttons you can't use, but that is only to be helpful. The server checks everything again.
