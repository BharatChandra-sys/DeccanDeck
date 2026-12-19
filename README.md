<img src="client/public/favicon.svg" alt="DeccanDeck logo" width="72">

# DeccanDeck

**Bug and issue management for small companies that need what Jira does, without its cost or setup.**

DeccanDeck takes a bug from the first report to a checked fix. It brings together problems the team reports and issues from its GitHub repositories, gives each one an owner, and keeps the full history.

[Architecture](docs/architecture.md) | [Diagrams](docs/diagrams.md) | [API](docs/API.md) | [Security](docs/security.md) | [Putting it online](docs/deployment.md) | [Backup and restore](docs/backup-recovery.md) | [Debugging](docs/debugging.md) | [Testing](TESTING.md) | [How Code0 was used](AI_USAGE.md) | [Changelog](CHANGELOG.md)

Built with MongoDB, Express, React and Node.js.

**Live demo:** https://deccan-deck.vercel.app

![Project overview](screenshots/dashboard.png)

## The problem

In a small company, problems arrive from everywhere. A client calls, a tester writes in a group chat, a developer opens an issue on GitHub. Each one is known to somebody, but no one can see all of them.

This is what usually goes wrong:

- **No owner.** Everyone has seen the message, and everyone thinks someone else is fixing it.
- **No order.** The loudest client is served first, while a more serious bug waits.
- **No proof.** A bug is called fixed, but nobody checked it, and it comes back a week later.
- **No memory.** When someone asks what was tried before, the answer is in an old chat, or with a person who has left.
- **No control.** The records are spread over chat apps and other companies' servers.

A shared spreadsheet helps for a while, but anyone can change or delete a row and nobody will know. Large tools solve this, but they cost more with every person and take time to set up.

DeccanDeck is for the companies in between. They can install it on their own server, collect every problem in one place, and follow each one until the fix has been checked.

## How DeccanDeck solves it

1. **Collect.** Report a bug in the app, or import issues from a GitHub repository.
2. **Decide.** Set how serious it is, how urgent it is, who fixes it and by when.
3. **Fix.** The issue moves through Reported, Triaged, In progress, Resolved and Closed. The server refuses to skip a step, and reopening needs a reason.
4. **Look back.** Every change is recorded with the person and the time, so the team can see what happened and who did it.

## Why a small company would use it

Jira is built for organisations of every size. A company with ten or twenty people often uses a small part of it, but pays for each person and needs someone to set it up.

| What a small company needs | What DeccanDeck does |
|---|---|
| A cost that doesn't grow with the team | The code is free to use under the MIT licence. There is no charge per person, only the cost of hosting |
| Room for all its records | DeccanDeck sets no limit on people, projects or issues. How much it can hold depends on the size of your database |
| To start on the first day | One fixed workflow and ready-made roles. Create the organisation, send the invite links and start |
| Control over its own data | It can run completely on your own server and database, and makes backups you can restore |
| Records that can be trusted | Every change is kept with the person and the time. Edited comments keep their earlier versions |
| To keep using GitHub | Issues are imported from your repositories and kept up to date |
| To show clients the progress | Viewers can see everything in a project and change nothing |

**An example.** A software company with 12 people looks after websites for five shops. Each shop is one project. Support staff report problems, the team lead decides what is urgent, developers see their work from all five shops on one page, and each shop owner can follow their own project as a viewer.

**When Jira is the better choice.** DeccanDeck has no sprints, custom workflows, time tracking or add-ons. A company that depends on those should use Jira.

## Features

**Reporting and fixing**

- Severity, priority, assignee, due date and labels on every issue.
- A list with search, filters and sorting, and a board where issues can be dragged to their next step.
- Comments on each issue. You can edit and delete your own. Earlier versions stay readable, and the history shows who deleted a comment.
- If two people change the same issue at once, the second one is told instead of overwriting the first.

**Working with GitHub**

- Search a public repository and import the issues you choose.
- Imported issues are checked for changes about every 10 minutes while someone has the project open. Nothing is ever sent back to GitHub.
- Sign in with GitHub and import from private repositories. This part is optional and needs a GitHub App.

**Organisations**

- One place for a company's people and projects.
- Invite links that work once. The person registers with the link and is in the company.
- The company role (owner, admin, employee or guest) decides who manages people. The project role decides what someone can do in each project, so one employee can lead one project and only view another.
- Removing someone ends their access to every project of the company in one step, and unassigns their open issues.
- A history of who joined, left, was invited or got another role.

**Working as a team**

- Four roles in each project: Owner, Admin, Member and Viewer. The server checks the role on every request.
- Notifications when an issue is assigned to you, changes status or gets a comment.
- An activity page that shows who did what.

**For visitors**

- A public start page, a [privacy policy](https://deccan-deck.vercel.app/privacy) and [terms and conditions](https://deccan-deck.vercel.app/terms). They say what is stored, who can see it and how to have it deleted.

**Planning**

- A home page with your open, overdue and upcoming work from every project.
- A calendar of due dates, and a report for the last eight weeks.
- Search across all your projects.

**Keeping data safe**

- A change and its history are saved together, or not at all.
- Automatic and manual database backups that can be checked and restored.
- Log files without passwords or cookies. Every error has a number on screen, and `npm run logs` finds it in the log.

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

```mermaid
%%{init: {"theme": "neutral"}}%%
flowchart LR
    browser[Browser] --> site[React website on Vercel]
    site -->|/api requests| api[Express server on Render]
    api --> db[(MongoDB Atlas)]
    api -->|read only| github[GitHub API]
```

Inside the server, a request passes through these layers in order:

- **Routes** list the addresses and the checks that run before each one.
- **Middleware** checks the login, the role in the project and the request limits.
- **Controllers** validate the request and send the response.
- **Services** hold the rules, such as who may close an issue.
- **Models** describe what is stored.

Vercel passes every `/api` request on to Render, so the browser only sees one address. [Architecture](docs/architecture.md) explains the decisions behind this, and [Diagrams](docs/diagrams.md) has the UML diagrams: use cases, classes, issue states, sequences and deployment.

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
| `MONGODB_URI` | Your Atlas connection string, with `/deccandeck` before the `?` |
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

### On a company's own server

One computer can run everything. The server also delivers the website, so nothing else has to be hosted.

You need Node.js and MongoDB. The tests run on MongoDB 8. It has to run as a [replica set](https://www.mongodb.com/docs/manual/tutorial/convert-standalone-to-replica-set/), even if it is a single computer, because DeccanDeck saves related changes in transactions.

```bash
npm ci --prefix client
npm run build --prefix client
npm ci --prefix server --omit=dev
npm start --prefix server
```

In `server/.env`, set `NODE_ENV` to `production`, `MONGODB_URI` to your own database and `CLIENT_URL` to the address people will open. That address needs HTTPS, because browsers don't send the login cookie without it.

The data then stays on your server. DeccanDeck only contacts GitHub, and only if you use the import.

The privacy policy and the terms are written for my site. Before people use your copy, replace them with your own in `client/src/features/public/LegalPages.jsx`.

If you prefer Docker, the [docker](docker/README.md) folder has an optional setup with the website, the server and MongoDB. It has not been built or run yet.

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

There are 226 server tests. They use a temporary database, so they never touch yours. The first run downloads MongoDB and can take a few minutes. [Testing](TESTING.md) lists what is covered and what isn't. GitHub also runs them, and builds the website, after every push to `main`.

## AI development experience

Two AI tools were used. **Claude Code** wrote most of the code, the tests and the first drafts of these documents, working from my requirements. **Code0** was used for the three tasks below.

| Task | How Code0 helped | What was checked | Outcome |
|---|---|---|---|
| Reviewing the login code | Listed possible security problems and wrote a missing test | Every point was compared with the code | Two real bugs fixed: a token still worked after logout, and a deleted user could still create a project |
| Building comments | Wrote the model, validation, service, routes and 20 tests | The code was reviewed and all server tests were run | Feature kept, after replacing one workaround and removing a duplicate check |
| Reviewing the server before release | Looked for missing limits, timeouts, checks and indexes | Every point was compared with the code | Added request limits, a time limit on database queries and an index. Several other points were wrong and were rejected |

[How Code0 was used](AI_USAGE.md) has the details, including what Code0 got wrong.

## Known limitations

- There is no password reset, and no emails are sent.
- Email addresses are not verified. Before you add someone to a personal project by email, check with them that the account is really theirs. Invite links to an organisation avoid this, as long as you send each link directly to the person.
- A project can't be handed over to a new owner, except when its owner leaves the organisation. The organisation's owner then takes it over.
- A project created without an organisation can't be moved into one later.
- Search, My issues and notifications only cover projects you are a member of, also for owners and admins of an organisation.
- If a request to create an issue or a comment is sent twice, for example after a lost connection, it is saved twice.
- GitHub sign-in and private imports have been tested against a simulated GitHub, not yet with a real account.
- The live demo does not make automatic backups, because the free server does not keep files.
- The frontend has no automated tests.

## Stretch features

These are not built yet. They are what I would add next, in this order:

1. **Password reset by email.** A link that works once, sent through an email service such as Brevo. The same service could verify email addresses and send invite links.
2. **Automated frontend tests.** Login, reporting an issue, what each role sees, and error messages.
3. **Sending changes back to GitHub.** Closing an issue here could close it on GitHub, if the team turns this on.
4. **Screenshots on issues.** Attaching a picture to a bug report, with limits on size and file type.
5. **Live updates.** New comments and status changes appear without reloading the page.
6. **Moving a project into an organisation.** For projects that were created before the organisation.
7. **Safe repeated requests.** A request sent twice after a lost connection is saved only once.

## License

DeccanDeck is released under the [MIT License](LICENSE). You can use, change and share it, also in a company, as long as you keep the licence text.
