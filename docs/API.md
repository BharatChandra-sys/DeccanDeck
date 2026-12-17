# API

Runs at `http://localhost:5000` by default.

Every POST, PATCH and DELETE under `/api` needs this header:

```
X-Requested-With: DeccanDesk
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

## Projects

All of these need a login.

| Request | Who | Body |
|---|---|---|
| `POST /api/projects` | Anyone | `name`, `description` (optional) |
| `GET /api/projects` | Anyone | Only lists your own projects |
| `GET /api/projects/:projectId` | Members | |
| `PATCH /api/projects/:projectId` | Owner | `name`, `description`, or both |
| `POST /api/projects/:projectId/archive` | Owner | |
| `POST /api/projects/:projectId/members` | Owner | `email` of a registered user |
| `DELETE /api/projects/:projectId/members/:userId` | Owner | |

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
      "memberCount": 1,
      "archivedAt": null,
      "createdAt": "2026-12-17T16:30:00.000Z",
      "updatedAt": "2026-12-17T16:30:00.000Z"
    }
  }
}
```

## Issues

| Request | Body |
|---|---|
| `POST /api/projects/:projectId/issues` | `title`, and optionally `description`, `severity`, `priority`, `assignee`, `dueDate` |
| `GET /api/projects/:projectId/issues` | |
| `GET /api/issues/:issueId` | |
| `PATCH /api/issues/:issueId` | `version` and the fields to change |
| `POST /api/issues/:issueId/transitions` | `version`, `status`, `reason` (required to reopen) |
| `POST /api/issues/:issueId/archive` | `version` |
| `GET /api/issues/:issueId/activity` | |
| `POST /api/issues/:issueId/comments` | `content` |
| `GET /api/issues/:issueId/comments` | |

Send the `version` you got when you loaded the issue. If someone saved first, you get a 409 and need to load it again.

The issue list accepts `search`, `state` (`open`, or `finished` for resolved and closed), `status`, `severity`, `priority`, `assignee` (a user ID or `unassigned`), `archived`, `sort` (`createdAt` or `priority`, with `-` in front for descending), `page` and `limit`.

- Severity and priority: `LOW`, `MEDIUM`, `HIGH`, `CRITICAL`
- Status: `REPORTED`, `TRIAGED`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`
- `dueDate` looks like `2026-12-31`

## Dashboard

`GET /api/dashboard/:projectId` returns the issue counts for a project.

## Health

| Request | Meaning |
|---|---|
| `GET /health/live` | The server is running |
| `GET /health/ready` | It can also reach the database. 503 if not |

## Status codes

| Code | When |
|---|---|
| 400 | Something in the request is invalid |
| 401 | Not logged in, or wrong email or password |
| 403 | Owner only, or the `X-Requested-With` header is missing |
| 404 | Doesn't exist, or you aren't a member |
| 409 | Email taken, already a member, project archived, or someone else saved first |
| 413 | Body too large |
| 429 | Too many login or registration attempts |
| 503 | Database is down |
