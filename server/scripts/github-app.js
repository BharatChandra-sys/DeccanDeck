import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';

const PORT = 3999;
const ENV_FILE = new URL('../.env', import.meta.url);
const here = `http://localhost:${PORT}`;
const state = randomBytes(16).toString('hex');

const settings = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8') : '';
const clientUrl = settings.match(/^CLIENT_URL=["']?([^"'\s]+)/m)?.[1] ?? 'http://localhost:5173';

// Extra addresses, such as the production one, can be given after the command.
const addresses = [...new Set([clientUrl, ...process.argv.slice(2)].map((url) => new URL(url).origin))];

const manifest = {
  name: `DeccanDesk ${randomBytes(2).toString('hex')}`,
  url: addresses.at(-1),
  description: 'Sign in to DeccanDesk and bring in issues from your repositories. Read only.',
  redirect_url: `${here}/done`,
  callback_urls: addresses.map((address) => `${address}/api/auth/github/callback`),
  setup_url: `${addresses.at(-1)}/account/github?result=installed`,
  setup_on_update: true,
  public: true,
  default_permissions: { issues: 'read', metadata: 'read', emails: 'read' },
};

const escapeHtml = (text) =>
  text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

const page = (content) => `<!doctype html><meta charset="utf-8"><title>DeccanDesk and GitHub</title>
<body style="font:16px/1.6 system-ui;max-width:36rem;margin:4rem auto;padding:0 1rem">${content}`;

const start = page(`<h1>Register DeccanDesk on GitHub</h1>
<p>GitHub will show the app's name, which you can change, and a button to create it.</p>
<p>It can read issues in repositories you choose, and the email of people who sign in. It cannot change anything.</p>
<form method="post" action="https://github.com/settings/apps/new?state=${state}">
<input type="hidden" name="manifest" value="${escapeHtml(JSON.stringify(manifest))}">
<button style="font:inherit;padding:.6rem 1rem">Continue on GitHub</button></form>`);

function saveSettings(values) {
  let text = existsSync(ENV_FILE) ? readFileSync(ENV_FILE, 'utf8') : '';
  for (const [name, value] of Object.entries(values)) {
    const line = `${name}=${value}`;
    const existing = new RegExp(`^${name}=.*$`, 'm');
    if (existing.test(text)) text = text.replace(existing, () => line);
    else text += `${text === '' || text.endsWith('\n') ? '' : '\n'}${line}\n`;
  }
  writeFileSync(ENV_FILE, text, { mode: 0o600 });
}

async function finish(url) {
  if (url.searchParams.get('state') !== state) throw new Error('This link is not from this setup.');
  const code = encodeURIComponent(url.searchParams.get('code') ?? '');
  const response = await fetch(`https://api.github.com/app-manifests/${code}/conversions`, {
    method: 'POST',
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'issue-importer' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`GitHub answered with ${response.status}. Please start again.`);
  const app = await response.json();
  saveSettings({
    GITHUB_APP_SLUG: app.slug,
    GITHUB_APP_CLIENT_ID: app.client_id,
    GITHUB_APP_CLIENT_SECRET: app.client_secret,
    GITHUB_APP_PRIVATE_KEY: Buffer.from(app.pem).toString('base64'),
  });
  return app.name;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, here);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  if (url.pathname === '/') return res.end(start);
  if (url.pathname !== '/done') return res.writeHead(404).end();
  try {
    const name = await finish(url);
    res.end(page('<h1>Done</h1><p>The keys are saved in server/.env. Restart the API server and close this page.</p>'));
    console.log(`Registered "${name}". The keys are saved in server/.env.\nRestart the API server to use them.`);
    server.close();
    server.closeAllConnections();
  } catch (error) {
    res.writeHead(400).end(page(`<h1>That did not work</h1><p>${escapeHtml(error.message)}</p>`));
    console.error(error.message);
  }
});

if (/^GITHUB_APP_CLIENT_ID=\S/m.test(settings)) {
  console.error('server/.env already has a GitHub App. Remove the GITHUB_APP_ lines to register a new one.');
  process.exitCode = 1;
} else {
  server.listen(PORT, 'localhost', () => {
    console.log(`Open ${here} in your browser to register the app.`);
    console.log(`It will work for: ${addresses.join(', ')}`);
  });
}
