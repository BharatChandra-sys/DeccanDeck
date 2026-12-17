# DeccanDesk

DeccanDesk is an issue tracker for small software teams. When a bug gets reported over chat, it's easy to lose track of who is fixing it and what was already tried. DeccanDesk keeps the bug, the person responsible and the history in one place.

![Project overview with issue counts by status and severity](screenshots/dashboard.png)

## What it does

- **Accounts:** register, log in and log out.
- **Projects:** create one, add people by email, archive it when it's finished.
- **Issues:** report a bug with a severity, priority, assignee and due date. Search, filter and sort the list.
- **Status:** an issue goes from Reported to Triaged, In progress, Resolved and Closed. Steps can't be skipped, and reopening needs a reason.
- **Comments and history:** people discuss the issue, and every change is recorded with who made it and when.
- **Board:** drag an issue to its next status. You can only make moves your role allows.
- **Overview:** how many issues are open, critical or assigned to you, plus your own work and anything nobody has picked up.

If two people edit the same issue, the second one is told about it instead of overwriting the first.

![List of issues with filters](screenshots/issues.png)

![Board with one column per status](screenshots/board.png)

<details>
<summary>More screenshots</summary>

One issue with its comments and history:

![Issue page](screenshots/issue.png)

On a phone, in dark mode:

![Issue list on a phone](screenshots/phone-dark.png)

</details>

## Built with

- **Frontend:** React, Vite, Tailwind CSS, React Router, TanStack Query
- **Backend:** Node.js, Express 5, Mongoose, Zod, bcrypt, JWT, Pino
- **Database:** MongoDB Atlas
- **Tests:** Vitest and Supertest

## Running it

You need [Node.js](https://nodejs.org) 22.12 or newer and a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster. You don't need to install MongoDB.

**1. Get the code**

```bash
git clone https://github.com/BharatChandra-sys/DeccanDeck.git
cd DeccanDeck
```

**2. Set up the database**

In Atlas, create a free cluster, add a database user, and allow your IP address under Network Access. Then press Connect, choose Drivers, and copy the connection string.

**3. Add the settings**

Copy `server/.env.example` to `server/.env` and fill in:

| Setting | What to put |
|---|---|
| `MONGODB_URI` | Your Atlas connection string, with `/deccandesk` before the `?` |
| `JWT_SECRET` | A random string of at least 32 characters |

This prints a good secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Never commit `.env`. Git already ignores it.

**4. Start it**

In one terminal:

```bash
cd server
npm install
npm run dev
```

In another:

```bash
cd client
npm install
npm run dev
```

Open the address the second one prints, normally http://localhost:5173.

## Tests

```bash
cd server
npm test
```

There are 102. They use a temporary database, so they never touch yours. The first run downloads it and can take a few minutes.

## What it doesn't do

- No password reset or email notifications.
- A project can't be unarchived, and comments can't be edited or deleted.
- The frontend has no automated tests.
- The backup steps are written down but haven't been tried yet.

## More

- [How it's put together](docs/architecture.md)
- [API](docs/API.md)
- [Security](docs/security.md)
- [Putting it online](docs/deployment.md)
- [Backup and restore](docs/backup-recovery.md)
- [Testing](TESTING.md)
- [How AI was used](AI_USAGE.md)
