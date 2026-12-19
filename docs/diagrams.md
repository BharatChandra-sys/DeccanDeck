# Diagrams

These diagrams show how DeccanDesk is used, what it stores and how its parts work together. They are drawn from the code. GitHub shows them as pictures.

1. [Use cases](#1-use-cases)
2. [Issue states](#2-issue-states)
3. [Classes](#3-classes)
4. [Changing the status of an issue](#4-changing-the-status-of-an-issue)
5. [Importing from GitHub](#5-importing-from-github)
6. [Deployment](#6-deployment)

## 1. Use cases

What each role can do in a project. The owner and admins of an organisation can do everything in its projects. A role can also do everything the roles above it can.

```mermaid
%%{init: {"theme": "neutral"}}%%
flowchart LR
    viewer([Viewer])
    member([Member])
    admin([Admin])
    owner([Owner])

    subgraph DeccanDesk
        read(Read issues, reports and activity)
        report(Report and edit issues)
        comment(Comment on issues)
        work(Work on assigned issues)
        import(Import issues from GitHub)
        people(Add and remove members)
        labels(Manage labels)
        archive(Archive issues)
        admins(Choose admins)
        project(Archive the project)
    end

    viewer --- read
    member --- report
    member --- comment
    member --- work
    admin --- import
    admin --- people
    admin --- labels
    admin --- archive
    owner --- admins
    owner --- project
```

The exact rules for every action are in [Security](security.md#who-can-do-what-in-a-project).

## 2. Issue states

These are the only moves the server allows.

```mermaid
%%{init: {"theme": "neutral"}}%%
stateDiagram-v2
    state "In progress" as InProgress
    [*] --> Reported
    Reported --> Triaged: Looked at and prioritised
    Triaged --> InProgress: Work starts
    InProgress --> Resolved: Fix is ready
    Resolved --> Closed: Fix is checked
    Resolved --> InProgress: Reopened with a reason
    Closed --> [*]
```

A member can start and resolve issues assigned to them, and close or reopen issues they reported. Owners and admins can do all of these.

## 3. Classes

One class for each MongoDB collection, with its main fields.

```mermaid
%%{init: {"theme": "neutral"}}%%
classDiagram
    class User {
        String name
        String email
        String passwordHash
        Number sessionVersion
        Object github
    }
    class Project {
        String name
        String description
        ObjectId owner
        ObjectId[] members
        ObjectId[] admins
        ObjectId[] viewers
        Label[] labels
        Date archivedAt
    }
    class Organisation {
        String name
    }
    class Membership {
        String role
        String title
    }
    class Invite {
        String role
        String title
        String tokenHash
        Date expiresAt
    }
    class OrganisationLog {
        String action
        Object changes
        String requestId
        Date createdAt
    }
    class Issue {
        String title
        String description
        String status
        String severity
        String priority
        Date dueDate
        Number version
        Object github
        Date archivedAt
    }
    class Comment {
        String content
        Date createdAt
        Date editedAt
        Revision[] revisions
    }
    class ActivityLog {
        String action
        Object changes
        String requestId
        Date createdAt
    }
    class Notification {
        String type
        Object details
        Date readAt
    }
    class GithubRepo {
        String name
        Boolean isPrivate
        Date cursor
        Date syncedAt
    }

    Organisation "1" *-- "*" Membership
    User "1" --> "*" Membership : has
    Organisation "1" *-- "*" Invite
    Organisation "1" *-- "*" OrganisationLog
    Organisation "0..1" --> "*" Project
    User "1" --> "*" Project : owns
    User "*" -- "*" Project : is a member of
    Project "1" *-- "*" Issue
    Project "1" *-- "*" GithubRepo : follows
    Project "1" *-- "*" ActivityLog
    User "1" --> "*" Issue : reports
    User "0..1" --> "*" Issue : is assigned to
    Issue "1" *-- "*" Comment
    User "1" --> "*" Comment : writes
    Issue "0..1" --> "*" ActivityLog
    User "1" --> "*" Notification : receives
```

## 4. Changing the status of an issue

The change, its history and the notifications are saved in one transaction. If one of them fails, none of them is saved.

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
    actor Person
    participant React
    participant Express
    participant Service as Issue service
    participant DB as MongoDB

    Person->>React: Press "Mark as resolved"
    React->>Express: POST /api/issues/:id/transitions
    Express->>DB: Find the user, issue and project
    Express->>Express: Check login, membership and role
    Express->>Service: New status and version
    Service->>Service: Is this move allowed?
    alt Not allowed, or someone else changed the issue first
        Service-->>React: Error with the reason
        React-->>Person: Show the message
    else Allowed
        Service->>DB: Start transaction
        Service->>DB: Save the issue
        Service->>DB: Save the history and notifications
        Service->>DB: Commit
        Service-->>React: The updated issue
        React-->>Person: Show the new status
    end
```

## 5. Importing from GitHub

Each person connects their own GitHub account, so they can only import what they can already see there. Public repositories work without connecting.

```mermaid
%%{init: {"theme": "neutral"}}%%
sequenceDiagram
    actor Admin
    participant App as DeccanDesk
    participant GitHub
    participant DB as MongoDB

    Admin->>App: Search a repository
    opt Private repository
        App->>GitHub: Does this person still have access?
        GitHub-->>App: Yes
    end
    App->>GitHub: Search open issues
    GitHub-->>App: Matching issues
    Admin->>App: Choose issues, assignee and priority
    App->>DB: Save the issues and their history together
    loop About every 10 minutes, while the project is open
        App->>GitHub: What has changed since the last check?
        GitHub-->>App: Changed issues
        App->>DB: Update the imported issues
    end
```

DeccanDesk only reads from GitHub. A change on GitHub never moves an issue to another status here.

## 6. Deployment

```mermaid
%%{init: {"theme": "neutral"}}%%
flowchart LR
    browser[Browser]
    subgraph vercel[Vercel]
        site[React website]
    end
    subgraph render[Render]
        api[Express server]
    end
    subgraph atlas[MongoDB Atlas]
        db[(Database)]
    end
    github[GitHub API]

    browser -->|HTTPS| site
    site -->|forwards /api| api
    api --> db
    api -->|read only| github
```

[Putting it online](deployment.md) has the settings.
