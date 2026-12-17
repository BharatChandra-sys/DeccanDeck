# How DeccanDesk is put together

A React app, one Express server and one MongoDB database. I didn't split it into services because a project this size doesn't need it.

## What happens to a request

Take adding a member, `POST /api/projects/:projectId/members`:

1. `requestContext` gives the request an ID. The same ID goes in the log and in the response.
2. The security headers, CORS, JSON body and cookies are handled.
3. `csrfProtection` checks for our custom header.
4. `requireDatabase` stops here with a 503 if MongoDB is down.
5. `requireAuth` works out who is logged in.
6. `projectAccess` checks that they are in the project, that they own it, and that it isn't archived.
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
| `utils` | The error class and the login token code |

When something behaves wrongly, the service is usually the place to look first.

## Database

**User**: name, email (unique), password hash, session version.

**Project**: name, description, owner, list of members, archived date.

**Issue**: title, details, project, reporter, assignee, severity, priority, status, due date, version.

**Comment**: issue, author, text.

**ActivityLog**: issue, who did it, what changed, request ID.

## Decisions worth explaining

**Roles aren't stored.** The owner is one field on the project, and everyone else in `members` is a member. Storing a role next to each person as well would mean two places that could disagree.

**Two people saving at once.** Each project has a version number. If it changed after you loaded it, your save fails with a 409 instead of wiping out the other person's change.

**History is saved with the change.** An issue and its history record are written in one transaction, so there is never a change without a record of it.

**Archive, not delete.** An archived project can still be read, but not changed. There is no unarchive yet.

**Indexes are created on startup.** The unique email rule depends on an index, so the server creates it each time it connects.

## Frontend

Everything is in `client/src`. Each folder in `features` holds the pages for one part of the app, and the `*Queries.js` file next to them holds its API calls. `services/api.js` is the only place that calls `fetch`.

The frontend hides buttons you can't use, but that is only to be helpful. The server checks everything again.
