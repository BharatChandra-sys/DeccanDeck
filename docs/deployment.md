# Putting it online

In production, Express also serves the built React app. So there is one server and one address, and the login cookie works without extra setup.

You need a host that runs Node.js and gives you HTTPS. HTTPS is required, because browsers don't send the login cookie without it.

## Host settings

Run these from the top folder of the repository.

| Setting | Value |
|---|---|
| Build command | `npm ci --prefix client --include=dev && npm run build --prefix client && npm ci --prefix server --omit=dev` |
| Start command | `npm start --prefix server` |
| Health check | `/health/ready` |

## Environment variables

Set these in the host's dashboard, not in a file:

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGODB_URI` | Atlas connection string, with its own database name |
| `JWT_SECRET` | A new random secret, not the one from your computer |
| `CLIENT_URL` | The public address, such as `https://example.com` |
| `TRUST_PROXY_HOPS` | `1` on most hosts |

Most hosts set `PORT` themselves.

`TRUST_PROXY_HOPS` is the number of proxies between the visitor and the server. If it's too low, everyone shares one login limit. If it's too high, someone can fake their address to get around it.

## Atlas

- Give the app its own database user with `readWrite` on this one database, not an admin account.
- Under Network Access, allow your host's outgoing IP addresses. Opening it to everyone (`0.0.0.0/0`) works, but then only the password protects the data.

## After it's up

1. Open `/health/ready`. It should say `ready`.
2. Register, create a project and report an issue.
3. Refresh the page while looking at an issue. It should load again.

If something fails, the error on screen has a reference number. Search the host's logs for it.
