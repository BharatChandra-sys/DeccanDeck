# TraceDesk

TraceDesk is an issue tracker for small software teams. When a bug gets reported over chat, it's easy to lose track of who is fixing it and what was already tried. TraceDesk keeps the bug, the person responsible and the history in one place.

It's a MERN project, and it's still being built.

## Where it is now

| Part | Status |
|---|---|
| Register, login, logout | Done |
| Projects and members | Done |
| Issues, assignment and status changes | Next |
| Comments and activity history | Planned |
| Dashboard, search and filters | Planned |
| React frontend | Planned |

So right now this is a backend API. Screenshots will go here once there is a UI.

## What works

- Create an account and log in. The session is kept in a cookie that page scripts can't read.
- Create a project, edit it, archive it.
- Add people to a project by email, or remove them.
- Only the owner can manage a project. Someone outside it gets "not found", so they can't even tell it exists.

## Built with

Node.js, Express 5, MongoDB with Mongoose, Zod, bcrypt, JWT and Pino. Tests use Vitest and Supertest. The frontend will use React, Vite and Tailwind.

## Running it

You need Node.js 20.19 or newer (I use 24) and a MongoDB database. A free MongoDB Atlas cluster is the easiest. A plain local MongoDB needs to be started as a replica set, because saving an issue together with its history will use transactions.

```bash
git clone https://github.com/BharatChandra-sys/DeccanDeck.git
cd DeccanDeck/server
npm install
```

Copy `.env.example` to `.env` and fill in two values:

- `MONGODB_URI`: your connection string, with a database name in it, such as `/tracedesk`
- `JWT_SECRET`: any random string of 32 characters or more. This prints one:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Then start it:

```bash
npm run dev
```

Open http://localhost:5000/health/ready. If it says `ready`, the server has reached the database.

To try the API in Postman, add the header `X-Requested-With: TraceDesk` to every POST, PATCH and DELETE request. Without it you get a 403. [docs/security.md](docs/security.md) explains why.

## Tests

```bash
npm test
```

You don't need a database for this. The tests download and start a temporary MongoDB, so the first run is slow.

## More

- [How it's put together](docs/architecture.md)
- [API](docs/API.md)
- [Security](docs/security.md)
- [Backup and restore](docs/backup-recovery.md)
- [Testing](TESTING.md)
- [How AI was used](AI_USAGE.md)
