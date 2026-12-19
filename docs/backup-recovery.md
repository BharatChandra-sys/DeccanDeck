# Backup and restore

DeccanDeck makes its own backups. You don't need to install any other program.

## Automatic backups

Set `BACKUP_DIR` in `server/.env` to turn them on. The example file already sets it to `backups`.

While the server runs, it makes a backup every 24 hours and keeps the newest 7. Each backup is one compressed file that shows the whole database as it was at a single moment, even if people were working.

A new backup is read back and its totals are compared before an old one is deleted. If a backup fails, the reason is written to the log and the server tries again within 30 minutes. A failed backup never stops the server.

| Setting | Default | Meaning |
|---|---|---|
| `BACKUP_DIR` | Off | Folder for the files |
| `BACKUP_EVERY_HOURS` | 24 | Time between backups |
| `BACKUP_KEEP` | 7 | Number of files to keep |

## Commands

Run these in the `server` folder. They use the database in `MONGODB_URI`.

| Command | What it does |
|---|---|
| `npm run backup` | Makes a backup now |
| `npm run backup:list` | Lists the backups, newest first |
| `npm run backup:check -- <file>` | Checks that a file is complete and shows what is in it |
| `npm run backup:restore -- <file> <database>` | Restores into a new, empty database |

A restore is refused if the database already has data, so it can't overwrite anything.

## If the data is lost

1. Stop the server.
2. Run `npm run backup:list` and choose a file.
3. Run `npm run backup:check -- <file>`.
4. Restore it under a new name, for example `npm run backup:restore -- <file> deccandeck_restored`.
5. In `server/.env`, change the database name in `MONGODB_URI` to the new name.
6. Start the server. It creates the indexes again.
7. Log in, open a few projects, and check that the members and issues are there.

Anything saved after the backup was made is lost. With the default settings, that is up to one day of work.

## Looking after the files

- They contain names, emails and password hashes, and they are not encrypted. Keep them private. Git ignores the `backups` folder.
- Copy them to another place as well. If the only copy is on the server, one broken disk takes everything.
- On a free Render server, files are lost at every restart. Run `npm run backup` from your own computer instead.
- Windows can do this every day. Change the folder and run this once in a Command Prompt. The computer has to be on at that time:

```
schtasks /Create /SC DAILY /ST 20:00 /TN "DeccanDeck backup" /TR "cmd /c cd /d C:\path\to\DeccanDeck\server && npm run backup"
```

## What has been tried

| What | Result |
|---|---|
| Automatic backup and manual backup, on a temporary database | Worked |
| Restoring that backup into an empty database | Every record came back |
| Restoring into a database that already had data | Refused, as it should be |
| Using a file that was cut short | Refused, as it should be |
| Backing up the real Atlas database | Worked, and the file passed the check |
| Restoring that Atlas backup into a temporary database on another computer, on 19 December 2026 | All 22 records came back identical |
| Restoring a backup into Atlas itself | Not done yet |

The automated tests in `server/tests/backup.test.js` cover the same steps and also check that IDs and dates come back exactly.
