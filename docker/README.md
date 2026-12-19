# Docker (optional)

DeccanDeck doesn't need Docker, and the live site doesn't use it. This folder is for a company that wants to run everything on its own server with one command: the website, the server and MongoDB.

The files pass Docker's configuration check, but the image has not been built or run yet.

From the main folder of the project, create `docker/.env` with a random secret of at least 32 characters:

```
JWT_SECRET=
```

Then start it and open http://localhost:5000:

```bash
docker compose -f docker/compose.yml up --build -d
```

| Task | Command |
|---|---|
| See the log | `docker compose -f docker/compose.yml exec app npm run logs` |
| Make a backup | `docker compose -f docker/compose.yml exec app npm run backup` |
| Stop, and keep the data | `docker compose -f docker/compose.yml down` |

- For other people to use it, put a web server with HTTPS in front, and set `CLIENT_URL` to its address and `TRUST_PROXY_HOPS` to 1. Browsers don't send the login cookie without HTTPS, except on localhost.
- The database has no password, because only the app can reach it. Don't open its port.
- `down -v` deletes the database and the backups.
- Backups are stored on the same computer. Copy them to another place too.
