# DeccanDesk

**DeccanDesk helps small software teams take a bug from the first report to a checked fix.** It brings together bugs the team reports and issues from its GitHub repositories, gives each one an owner, and makes sure no step is skipped on the way to closing it.

Built with MongoDB, Express, React and Node.js.

**Live demo:** https://deccan-deck.vercel.app

Register with any name and email. The server is on a free plan and sleeps after about 15 minutes without visits, so the first request can take up to a minute.

![Project overview](screenshots/dashboard.png)

## The problem

In a small team, bugs arrive in chats, calls and GitHub. A few days later, nobody is sure who is fixing which one, what was already tried, or whether the fix was ever checked. Some bugs are marked as done without anyone having worked on them.

## How DeccanDesk solves it

1. **Collect.** Report a bug in the app, or import issues from a GitHub repository.
2. **Decide.** Set how serious it is, how urgent it is, who fixes it and by when.
3. **Fix.** The issue moves through Reported, Triaged, In progress, Resolved and Closed. The server refuses to skip a step, and reopening needs a reason.
4. **Look back.** Every change is recorded with the person and the time, so the team can see what happened and who did it.

## Who it is for

- **Team leads**, who need to see what is open, critical, overdue or waiting for someone.
- **Developers**, who want one list of their own work from every project.
- **Testers and support staff**, who report a problem and want to know when it is fixed.
- **Clients or managers**, who can follow the progress as viewers without changing anything.

## Features

**Reporting and fixing**

- Severity, priority, assignee, due date and labels on every issue.
- A list with search, filters and sorting, and a board where issues can be dragged to their next step.
- Comments on each issue. You can edit and delete your own.
- If two people change the same issue at once, the second one is told instead of overwriting the first.

**Working with GitHub**

- Search a public repository and import the issues you choose.
- Imported issues are checked for changes about every 10 minutes while someone has the project open. Nothing is ever sent back to GitHub.
- Sign in with GitHub and import from private repositories. This part is optional and needs a GitHub App.

**Working as a team**

- Four roles in each project: Owner, Admin, Member and Viewer. The server checks the role on every request.
- Notifications when an issue is assigned to you, changes status or gets a comment.
- An activity page that shows who did what.

**Planning**

- A home page with your open, overdue and upcoming work from every project.
- A calendar of due dates, and a report for the last eight weeks.
- Search across all your projects.

**Keeping data safe**

- A change and its history are saved together, or not at all.
- Automatic and manual database backups that can be checked and restored.
- Log files without passwords or cookies, and an error number on screen that can be found in them.

## Screenshots

Issues, with search and filters:

![List of issues with filters](screenshots/issues.png)

The board, with one column per step:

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
- The live demo does not make automatic backups, because the free server does not keep files.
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
