# API

Runs at `http://localhost:5000` by default.

Every POST, PATCH and DELETE under `/api` needs this header:

```
X-Requested-With: DeccanDeck
```

Logging in sets a cookie. Postman and browsers send it back on their own.

## Responses

When it works:

```json
{ "success": true, "data": { } }
```

When it doesn't:

```json
{
  "success": false,
  "error": {
    "code": "PROJECT_NOT_FOUND",
    "message": "Project not found.",
    "requestId": "req_..."
  }
}
```

Search the server log for the `requestId` to find what happened. Validation errors also have a `details` list showing which field was wrong.

## Accounts

| Request | Body | Notes |
|---|---|---|
| `POST /api/auth/register` | `name`, `email`, `password` | 201, and you are logged in |
| `POST /api/auth/login` | `email`, `password` | |
| `POST /api/auth/logout` | | Logs out every device |
| `GET /api/auth/me` | | The logged-in user |
| `PATCH /api/auth/me` | `name` | |
| `POST /api/auth/password` | `currentPassword`, `newPassword` | Logs out every other device. `currentPassword` isn't needed if the account has no password yet |

### GitHub sign-in

| Request | Notes |
|---|---|
| `POST /api/auth/github/start` | Returns the GitHub address to open |
| `GET /api/auth/github/callback` | GitHub sends the browser back here. It answers with a page, not JSON |
| `POST /api/auth/github/connect` | Same as `start`, but connects GitHub to the logged-in account |
| `GET /api/auth/github` | Shows the connected account and its repositories |
| `DELETE /api/auth/github` | Disconnects GitHub |

## Your work

These collect things from every project you are in.

| Request | Accepts |
|---|---|
| `GET /api/me/summary` | `today`, such as `2026-12-19` (required) |
| `GET /api/me/issues` | `relation` (`assignee` or `reporter`), `state`, `sort`, `page`, `limit` |
| `GET /api/me/search` | `q`, at least 2 characters (required), `sort`, `page`, `limit` |
| `GET /api/me/notifications` | `unread=true`, `page`, `limit` |
| `POST /api/me/notifications/read` | Body: `id` to mark one as read, or nothing to mark them all |

## Organisations

All of these need a login, except reading an invite. "Admin" means the owner can do it too.

| Request | Who | Body |
|---|---|---|
| `GET /api/organisations` | Anyone | Only lists the ones you are in |
| `POST /api/organisations` | Anyone | `name` |
| `GET /api/organisations/:organisationId` | Everyone in it | The list of people is empty for guests |
| `PATCH /api/organisations/:organisationId` | Admin | `name` |
| `GET /api/organisations/:organisationId/projects` | Everyone in it | Admins get all projects, others only their own |
| `POST /api/organisations/:organisationId/leave` | Everyone but the owner | |
| `GET /api/organisations/:organisationId/history` | Admin | |
| `PATCH /api/organisations/:organisationId/people/:userId` | Admin | `role`, `title`, or both |
| `DELETE /api/organisations/:organisationId/people/:userId` | Admin | |
| `GET /api/organisations/:organisationId/invites` | Admin | |
| `POST /api/organisations/:organisationId/invites` | Admin | `role` and `title`, both optional |
| `DELETE /api/organisations/:organisationId/invites/:inviteId` | Admin | |
| `POST /api/invites/read` | Anyone, without a login | `token` |
| `POST /api/invites/accept` | Anyone | `token` |

- `role` is `admin`, `employee` or `guest`. Only the owner can give or take away `admin`.
- When the owner sets someone's role to `owner`, they become an admin themselves.
- Creating an invite returns its `token` once. The link to send is `/join#` followed by the token.
- The project list accepts `page`, `limit` and `archived=true`. The history accepts `page` and `limit`.

## Projects

All of these need a login. "Admin" means the owner can do it too.

| Request | Who | Body |
|---|---|---|
| `POST /api/projects` | Anyone | `name`, `description` (optional), `organisation` (optional, an organisation ID. Not for guests) |
| `GET /api/projects` | Anyone | Only lists your own projects |
| `GET /api/projects/:projectId` | Members | |
| `PATCH /api/projects/:projectId` | Admin | `name`, `description`, or both |
| `POST /api/projects/:projectId/archive` | Owner | |
| `POST /api/projects/:projectId/restore` | Owner | |
| `POST /api/projects/:projectId/leave` | Members, but not the owner | |
| `POST /api/projects/:projectId/members` | Admin | `email` of a registered user, `role` (optional) |
| `PATCH /api/projects/:projectId/members/:userId` | Admin | `role` |
| `DELETE /api/projects/:projectId/members/:userId` | Admin | |
| `POST /api/projects/:projectId/labels` | Admin | `name`, `color` |
| `PATCH /api/projects/:projectId/labels/:labelId` | Admin | `name`, `color`, or both |
| `DELETE /api/projects/:projectId/labels/:labelId` | Admin | |
| `GET /api/projects/:projectId/activity` | Members | |

- `role` is `admin`, `member` or `viewer`. Only the owner can add, change or remove an admin.
- `color` is `gray`, `red`, `orange`, `green`, `teal`, `blue`, `purple` or `pink`.
- The activity list accepts `about` (`issues` or `project`), `actor` (a user ID), `page` and `limit`.

The project list accepts `page`, `limit` (20 by default, 50 at most) and `archived=true`.

Example:

```
POST /api/projects

{ "name": "E-Commerce Platform", "description": "Web shop" }
```

```json
{
  "success": true,
  "data": {
    "project": {
      "id": "6761a0c2f1b2c3d4e5f60718",
      "name": "E-Commerce Platform",
      "description": "Web shop",
      "role": "owner",
      "organisationId": null,
      "memberCount": 1,
      "archivedAt": null,
      "createdAt": "2026-12-17T16:30:00.000Z",
      "updatedAt": "2026-12-17T16:30:00.000Z"
    }
  }
}
```

## Issues

Viewers can only use the GET requests. [Security](security.md) has the full list of who can do what.

| Request | Body |
|---|---|
| `POST /api/projects/:projectId/issues` | `title`, and optionally `description`, `severity`, `priority`, `assignee`, `dueDate`, `labels` |
| `GET /api/projects/:projectId/issues` | |
| `GET /api/issues/:issueId` | |
| `PATCH /api/issues/:issueId` | `version` and the fields to change |
| `POST /api/issues/:issueId/transitions` | `version`, `status`, `reason` (required to reopen) |
| `POST /api/issues/:issueId/archive` | `version` |
| `POST /api/issues/:issueId/restore` | `version` |
| `GET /api/issues/:issueId/activity` | |
| `POST /api/issues/:issueId/comments` | `content` |
| `GET /api/issues/:issueId/comments` | |
| `PATCH /api/issues/:issueId/comments/:commentId` | `content` |
| `GET /api/issues/:issueId/comments/:commentId/revisions` | |
| `DELETE /api/issues/:issueId/comments/:commentId` | |

Send the `version` you got when you loaded the issue. If someone saved first, you get a 409 and need to load it again.

The issue list accepts `search`, `state` (`open`, or `finished` for resolved and closed), `status`, `severity`, `priority`, `assignee` (a user ID or `unassigned`), `label` (a label ID), `dueFrom`, `dueTo`, `archived`, `sort` (`createdAt`, `priority` or `dueDate`, with `-` in front for descending), `page` and `limit`.

- Severity and priority: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`
- Status: `REPORTED`, `TRIAGED`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`
- Dates look like `2026-12-31`
- `labels` is a list of up to 10 label IDs from the same project

## Dashboard

| Request | Returns |
|---|---|
| `GET /api/dashboard/:projectId` | The issue counts for a project |
| `GET /api/dashboard/:projectId/report` | Reported and resolved issues for the last eight weeks, the usual time to resolve, open work per person, and the oldest open issues |

## Importing from GitHub

| Request | Who | Accepts |
|---|---|---|
| `GET /api/projects/:projectId/github` | Members | Lists the repositories this project follows |
| `GET /api/projects/:projectId/github/issues` | Admin | `repo`, `search`, `page` |
| `POST /api/projects/:projectId/github/import` | Admin | Body: `repo`, `search` and `page` from the search, `numbers` of the chosen issues, and optionally `assignee`, `priority`, `severity` |
| `POST /api/projects/:projectId/github/sync` | Members | Checks for changes, at most every 10 minutes |
| `DELETE /api/projects/:projectId/github/repos/:repoId` | Admin | Stops following a repository. Its issues stay |

`repo` is `owner/repository` or a GitHub link. A project can follow five repositories.

## Health and version

| Request | Meaning |
|---|---|
| `GET /health/live` | The server is running |
| `GET /health/ready` | It can also reach the database. 503 if not |
| `GET /api/about` | The version, and whether GitHub sign-in is set up |

## Status codes

| Code | When |
|---|---|
| 400 | Something in the request is invalid |
| 401 | Not logged in, or wrong email or password |
| 403 | Your role doesn't allow it, or the `X-Requested-With` header is missing |
| 404 | Doesn't exist, or you aren't a member |
| 409 | Email taken, already a member, not in the project's organisation, project archived, or someone else saved first |
| 413 | Body too large |
| 429 | Too many requests. The limits are listed in [Security](security.md) |
| 502 | GitHub could not be reached |
| 503 | The database is down, or GitHub's own limit has been reached |
