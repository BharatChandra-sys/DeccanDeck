# Changelog

Versions follow [semantic versioning](https://semver.org). The first number changes when something that worked before stops working the same way, the second when a feature is added, and the third for fixes. Every release has a Git tag, and the Help page shows the version you are running.

## 1.6.0 (19 December 2026)

### Added
- A menu and a full footer on the public pages
- An example on the start page that follows one issue from report to checked fix
- A section on who DeccanDeck is for

## 1.5.0 (19 December 2026)

### Added
- A public start page that explains DeccanDeck, also while the server is still waking up
- Privacy policy, and terms and conditions
- A page for addresses that don't exist

### Changed
- The workspace home page moved from `/` to `/home`

## 1.4.0 (19 December 2026)

### Added
- `npm run logs`, which shows errors, slow requests, or everything about one request or person
- The log marks requests that take a second or longer, and names the fields of an invalid request
- A guide for finding out what went wrong
- An optional Docker setup in its own folder

## 1.3.4 (19 December 2026)

### Added
- A place on the Organisations page to paste an invite link. Before this, a link could only be opened

## 1.3.3 (19 December 2026)

### Changed
- The project is called DeccanDeck everywhere, the same as its repository and address. It was DeccanDesk before. Everyone has to log in once more, and older backups can still be restored

## 1.3.2 (19 December 2026)

### Fixed
- Someone removed or given a lower role while their request was being handled could still have that one change saved. Access is now checked again in the transaction that saves it

### Added
- The tests and the website build run on GitHub after every push to main

## 1.3.1 (19 December 2026)

### Fixed
- On a slow connection, a new project could be saved outside the organisation it was meant for. The form now waits until the organisations have loaded

## 1.3.0 (19 December 2026)

### Added
- Organisations, with the roles owner, admin, employee and guest, and an optional job title for each person
- Invite links that work once and end after 7 days
- Projects that belong to an organisation. Its owner and admins can manage all of them
- Removing a person from an organisation, or leaving it, ends access to all of its projects
- A history of changes to the people in an organisation

Existing projects stay as they are and belong to no organisation.

## 1.2.0 (19 December 2026)

### Added
- Earlier versions of an edited comment. Press "Edited" next to a comment to read them
- The issue history shows who edited or deleted a comment, and whose comment was deleted

## 1.1.0 (19 December 2026)

### Added
- Home page with your work, deadlines and updates from every project
- My issues, Notifications, and Search across projects
- Calendar of due dates, and Reports for the last eight weeks
- Labels on issues, with a filter
- Account page to change your name, password and theme
- Help page
- Sign in with GitHub, and import issues from private repositories
- Editing and deleting comments
- Restoring archived projects and issues, and leaving a project
- A limit on how many requests one person can send per minute
- A 10 second limit on database queries

### Changed
- Members and Settings are separate pages
- New logo, simpler colours with a light theme by default, and the same text sizes and spacing on every page
- Failed logins are counted per account, so one person's mistakes don't lock out everyone on the same network
- The website runs on port 5174 during development. It was 5173

## 1.0.0 (17 December 2026)

- Accounts, projects, issues, comments and activity history
- Issue board, overview page, search and filters
- Import from public GitHub repositories, with regular updates
- Owner, Admin, Member and Viewer roles
- Daily log files, and database backups that can be checked and restored
