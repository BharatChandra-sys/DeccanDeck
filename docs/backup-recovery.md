# Backup and restore

**These steps haven't been tried on DeccanDesk yet, and no automatic backup is set up.** A backup only counts once it has been restored, so the table at the bottom stays empty until that's done.

## The plan

- Back up once a day, and before any change to the database structure.
- Keep the last seven.
- Keep them encrypted and away from the database server. If both are in one place, you can lose both together.
- Never put them in Git.

## Before you start

Install the [MongoDB Database Tools](https://www.mongodb.com/docs/database-tools/installation/). They are separate from MongoDB itself.

Create a file called `backup.yaml` **outside this repository**, with a connection string that has no database name at the end:

```yaml
uri: mongodb+srv://USER:PASSWORD@YOUR-CLUSTER.mongodb.net/
```

Using a file keeps the password out of your terminal history. The commands below assume the database is called `deccandesk`.

## Back up

```bash
mongodump --config=/path/to/backup.yaml --db=deccandesk --gzip --archive=/path/to/backups/deccandesk-2026-12-17.gz
```

Run it when nobody is using the app. If data changes while it runs, the copy can be slightly inconsistent.

## Restore

Restore into a new database, not over the live one:

```bash
mongorestore --config=/path/to/backup.yaml --gzip --archive=/path/to/backups/deccandesk-2026-12-17.gz --nsInclude="deccandesk.*" --nsFrom="deccandesk.*" --nsTo="deccandesk_restore.*"
```

## Check it

1. Compare the number of users and projects in both databases.
2. Open a few projects and check that the owner and members are real users.
3. Point `MONGODB_URI` at `deccandesk_restore` and start the server.
4. Log in with an existing account and open a project.

Delete `deccandesk_restore` when you're done.

## Restore tests

| Date | Backup | Result |
|---|---|---|
| Not done yet | | |
