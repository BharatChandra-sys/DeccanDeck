# Putting it online

The server runs on [Render](https://render.com) and the website on [Vercel](https://vercel.com). The database stays in MongoDB Atlas.

`client/vercel.json` makes Vercel pass every `/api` request on to Render. The browser only sees the Vercel address, so the login cookie works without loosening its `SameSite=Strict` setting.

To run everything on one computer instead, such as a company's own server, follow [On a company's own server](../README.md#on-a-companys-own-server).

## 1. The server on Render

Create a **Web Service** from the GitHub repository:

| Setting | Value |
|---|---|
| Branch | `main` |
| Root directory | `server` |
| Build command | `npm ci --omit=dev` |
| Start command | `npm start` |
| Health check path | `/health/ready` |

Add these environment variables in Render's dashboard, not in a file:

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Atlas connection string, with its own database name |
| `JWT_SECRET` | A new random secret, not the one from your computer |
| `CLIENT_URL` | The Vercel address, such as `https://example.vercel.app`, without a slash at the end |
| `TRUST_PROXY_HOPS` | `1` |

Render sets `PORT` itself.

`TRUST_PROXY_HOPS` is the number of proxies between the visitor and the server. If it's too low, many visitors share one login limit. If it's too high, someone can fake their address to get around it. With `1`, the server sees the address of a proxy and not the visitor, so the limits that count by network address are shared between visitors. It stays at `1` because the Render address can also be opened directly, and a higher number would let someone there fake their address. The limits for logged-in people count by account and are not affected.

## 2. The website on Vercel

1. Open `client/vercel.json` and check that the `/api` line has your own Render address. Commit it if you changed it.
2. Import the same repository in Vercel, with these settings:

| Setting | Value |
|---|---|
| Root directory | `client` |
| Framework | Vite |

3. After the first deployment, copy the Vercel address into `CLIENT_URL` on Render. Render then restarts the server.

## Atlas

- Give the app its own database user with `readWrite` on this one database, not an admin account.
- Under Network Access, allow Render's outgoing IP addresses. Opening it to everyone (`0.0.0.0/0`) works, but then only the password protects the data.

## GitHub sign-in (optional)

1. Copy the four `GITHUB_APP_` values from `server/.env` to Render's environment variables. Set all four, or none.
2. In the GitHub App's settings, add `https://YOUR-VERCEL-ADDRESS/api/auth/github/callback` as a second redirect URI.
3. Change the setup URL to `https://YOUR-VERCEL-ADDRESS/account/github?result=installed`.

## On Render's free plan

- The server goes to sleep after about 15 minutes without visits. The next request can take up to a minute. To keep it awake, let a free service such as [cron-job.org](https://cron-job.org) open `/health/live` on the Render address every 10 minutes.
- Files on its disk are lost at every restart. Leave `LOG_DIR` and `BACKUP_DIR` unset. Logs still appear in Render's dashboard.
- Make backups from your own computer with `npm run backup`. See [Backup and restore](backup-recovery.md).

## After it's up

1. Open `/health/ready` on the Render address. It should say `ready`.
2. On the Vercel address, register, create a project and report an issue.
3. Refresh the page while looking at an issue. It should load again.

If something fails, the error on screen has a reference number. Search Render's logs for it.
