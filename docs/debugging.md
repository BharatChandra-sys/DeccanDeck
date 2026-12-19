# Finding out what went wrong

Every request gets an ID. When something breaks, the website shows it as "Reference", and the same ID is in the log.

## Reading the log

Set `LOG_DIR` in `server/.env` to keep log files. The example file sets it to `logs`. There is one file per day, and files older than 14 days are deleted.

Run these in the `server` folder:

| Command | What it shows |
|---|---|
| `npm run logs` | The last 50 lines |
| `npm run logs -- --errors` | Only errors, with the place in the code |
| `npm run logs -- --problems` | Errors and refused requests |
| `npm run logs -- --slow` | Requests that took a second or longer |
| `npm run logs -- --request req_...` | Everything about one request |
| `npm run logs -- --user <id>` | Everything one person did |
| `npm run logs -- --last 200` | More lines |
| `npm run logs -- <file>` | Another file, such as one saved from Render |

Times are in UTC, which is 5 hours and 30 minutes behind India. A line looks like this:

```
2026-12-19 10:00:02  WARN   POST /api/projects 400 5ms  VALIDATION_ERROR  fields: name  user 6761...  req_4f1c...
```

## Where to look

| What you see | Where to look first |
|---|---|
| A reference number on the screen | `npm run logs -- --request` with that number |
| Nothing loads | `/health/live` shows if the server runs, and `/health/ready` if it reaches the database |
| 400 | The fields named in the log line |
| 403 or 404 | The person's role in the project or organisation |
| 409 | Someone else saved first, or the item is archived. This is usually not a bug |
| 500 | `npm run logs -- --errors`. The first line of the stack that starts in `server/src` is the place |
| 503 | The database can't be reached. In Atlas, check Network Access and whether the cluster is paused |

For more detail, set `LOG_LEVEL=debug` and restart the server.

## On Render

The free server does not keep files, so the log is only on the Logs page in Render. To search it, save the lines to a file and run `npm run logs -- <file>`. Lines that are not from DeccanDeck are skipped.

## What is never logged

Passwords, tokens, cookies, and what people type. If a field is invalid, only its name is logged.
