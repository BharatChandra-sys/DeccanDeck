# DeccanDesk

DeccanDesk is an issue tracker for small software teams, built with MongoDB, Express, React and Node.js.

**Live demo:** being set up, the address will be added here

The server is on a free plan and sleeps after about 15 minutes without visits, so the first request can take up to a minute. You can register with any name and email.

## The problem

When a bug is reported over chat, the team soon loses track of it. Nobody is sure who is fixing it, what was already tried, or whether the fix was ever checked.

DeccanDesk keeps the bug, the person responsible and the full history in one place. An issue has to go through fixed steps, so it can't be marked as finished before someone has worked on it and checked the fix.

![Project overview with issue counts by status and severity](screenshots/dashboard.png)

## Features

**Working on issues**

- Report a bug with a severity, priority, assignee, due date and labels.
- Every issue moves through Reported, Triaged, In progress, Resolved and Closed. Steps can't be skipped, and reopening needs a reason.
- Search, filter, sort and page through the list, or drag issues on the board.
- Discuss an issue in comments. You can edit your own comments.
- Every change to an issue is recorded with who made it and when.
- If two people edit the same issue, the second one is told about it instead of overwriting the first.

**Working with a team**

- Four roles in each project: Owner, Admin, Member and Viewer.
- An activity page that shows who did what in a project.
- Notifications when an issue is assigned to you, changes status or gets a comment.

**Seeing what needs doing**

- A home page with your open, overdue and upcoming work from every project.
- For each project: an overview, a calendar of due dates, and a report for the last eight weeks.
- Search across all your projects.

**Bringing in GitHub issues**

- Search a public GitHub repository and import the issues you choose.
- DeccanDesk checks GitHub for changes while someone has the project open. It never sends anything back to GitHub.
- Sign in with GitHub and import from private repositories. This part is optional and needs a GitHub App.

![List of issues with filters](screenshots/issues.png)

![Board with one column per status](screenshots/board.png)

One issue with its comments and history:

![Issue page](screenshots/issue.png)

On a phone, in dark mode:

![Issue list on a phone](screenshots/phone-dark.png)

## Technologies

| Part | Used |
|---|---|
| Frontend | React, Vite, Tailwind CSS, React Router, TanStack Query |
| Backend | Node.js, Express 5, Mongoose, Zod, bcrypt, JWT, Pino |
| Database | MongoDB Atlas |
| Tests | Vitest, Supertest |

## Architecture

There is one React app, one Express server and one MongoDB database.

```
Browser (React)
   |  JSON over HTTP, login kept in a cookie
Express
   routes -> middleware -> controllers -> services -> models
   |
MongoDB Atlas
```

- **Routes** list the addresses and the checks that run before each one.
- **Middleware** checks the login, the role in the project and the request limits.
- **Controllers** validate the request and send the response.
- **Services** hold the rules, such as who may close an issue.
- **Models** describe what is stored.

Online, the website is on Vercel and the server is on Render. Vercel passes every `/api` request on to Render, so the browser only sees one address. [How DeccanDesk is put together](docs/architecture.md) explains the decisions behind this.

## Setup

You need [Node.js](https://nodejs.org) 22.12 or newer and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster. You don't need to install MongoDB.

**1. Get the code**

```bash
git clone https://github.com/BharatChandra-sys/DeccanDeck.git
cd DeccanDeck
```

**2. Install the packages**

```bash
npm install --prefix server
npm install --prefix client
```

**3. Set up the database**

In Atlas, create a free cluster, add a database user, and allow your IP address under Network Access. Then press Connect, choose Drivers, and copy the connection string.

**4. Add the settings**

Copy `server/.env.example` to `server/.env` and fill in these two:

| Setting | What to put |
|---|---|
| `MONGODB_URI` | Your Atlas connection string, with `/deccandesk` before the `?` |
| `JWT_SECRET` | A random string of at least 32 characters |

This prints a good secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

The other settings already have working values. Never commit `.env`. Git ignores it.

## Running it

Start the server in one terminal. It runs at http://localhost:5000.

```bash
cd server
npm run dev
```

Start the website in another:

```bash
cd client
npm run dev
```

Open http://localhost:5174, register an account and create a project.

### GitHub sign-in (optional)

Importing from public repositories works without this step. To sign in with GitHub or use private repositories, register a GitHub App:

```bash
cd server
npm run github:setup
```

Open http://localhost:3999 and follow the page. It creates the app on GitHub and saves its keys in `server/.env`. Restart the server afterwards.

## Testing

```bash
cd server
npm test
```

There are 182 server tests. They use a temporary database, so they never touch yours. The first run downloads MongoDB and can take a few minutes. [Testing](TESTING.md) lists what is covered and what isn't.

## AI development experience

Two AI tools were used. **Claude Code** wrote most of the code, the tests and the first drafts of these documents, working from my requirements. **Code0** was used for the three tasks below.

| Task | How Code0 helped | What was checked | Outcome |
|---|---|---|---|
| Reviewing the login code | Listed possible security problems and wrote a missing test | Every point was compared with the code | Two real bugs fixed: a token still worked after logout, and a deleted user could still create a project |
| Building comments | Wrote the model, validation, service, routes and 20 tests | The code was reviewed and all server tests were run | Feature kept, after replacing one workaround and removing a duplicate check |
| Reviewing the server before release | Looked for missing limits, timeouts, checks and indexes | Every point was compared with the code | Added request limits, a time limit on database queries and an index. Several other points were wrong and were rejected |

[How AI was used](AI_USAGE.md) has the details, including what Code0 got wrong.

## Known limitations

- There is no password reset, and no emails are sent.
- Email addresses are not verified. Before you add someone to a project, check with them that the account is really theirs.
- A project can't be handed over to a new owner.
- If a request to create an issue or a comment is sent twice, for example after a lost connection, it is saved twice.
- GitHub sign-in and private imports have been tested against a simulated GitHub, not yet with a real account.
- The frontend has no automated tests.

## More documents

- [Architecture](docs/architecture.md)
- [API](docs/API.md)
- [Security](docs/security.md)
- [Putting it online](docs/deployment.md)
- [Backup and restore](docs/backup-recovery.md)
- [Testing](TESTING.md)
- [How AI was used](AI_USAGE.md)
- [Changelog](CHANGELOG.md)
