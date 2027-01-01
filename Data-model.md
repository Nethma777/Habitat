# Data Model

This document describes what information Habitat stores and how it is connected. It is the plan for the PostgreSQL database.

> This page explains the habit tracking part in detail. Journals, pages, moods, goals and the rest are in the [full data model](docs/05-diagrams.md#6-data-model).

## The Big Picture

- One **user** has many **habits**.
- One **habit** has many **entries** (one per day).

```mermaid
erDiagram
    USERS ||--o{ HABITS : has
    HABITS ||--o{ ENTRIES : has

    USERS {
        int id PK
        text name
        text email
        text password_hash
        timestamp created_at
    }
    HABITS {
        int id PK
        int user_id FK
        text name
        text type
        text unit
        text direction
        int target_value
        text color
        boolean suggestions_on
        date start_date
        date end_date
        date archived_on
        timestamp created_at
    }
    ENTRIES {
        int id PK
        int habit_id FK
        date entry_date
        int value
        text note
        timestamp created_at
    }
```

## Tables

### users
The people who sign up for the app.

| Column | Type | Notes |
|---|---|---|
| id | integer (primary key) | Unique ID for each user |
| name | text | Display name |
| email | text, unique | Used to log in |
| password_hash | text | The password is **never** stored as plain text, only a hash |
| created_at | timestamp | When the account was made |

### habits
The things a user wants to track.

| Column | Type | Notes |
|---|---|---|
| id | integer (primary key) | Unique ID for each habit |
| user_id | integer (foreign key to users) | Who owns this habit |
| name | text | For example "Reduce screen time" |
| type | text | `check` (done or not done) or `amount` (a number, like minutes) |
| unit | text, optional | For `amount` habits, for example "minutes" or "glasses" |
| direction | text, optional | For `amount` habits: `down` (less is better, like screen time) or `up` (more is better, like reading) |
| target_value | integer, optional | The daily target, in the habit's unit |
| start_date | date | When tracking begins |
| end_date | date, optional | When the habit period ends (end of the week or month). Empty means ongoing |
| color | text | The petal colour used for this habit |
| suggestions_on | boolean | Whether to suggest a "beat yesterday" target |
| archived_on | date, optional | The day the habit was hidden. Its history is kept, and old heat maps still know it was active |
| created_at | timestamp | When the habit was created |

### entries
What the user logs each day for a habit.

| Column | Type | Notes |
|---|---|---|
| id | integer (primary key) | Unique ID for each entry |
| habit_id | integer (foreign key to habits) | Which habit this entry belongs to |
| entry_date | date | Which day this is for |
| value | integer | For `check` habits: 1 = done, 0 = not done. For `amount` habits: the number logged (for example 175 minutes) |
| note | text, optional | A short note, such as "bad day, lots of travel" |
| created_at | timestamp | When it was logged |

**Rule:** a habit can have only **one entry per day**. In SQL this is a unique constraint on (`habit_id`, `entry_date`).

## Relationships in Plain Sentences

- One user can have many habits, and each habit belongs to exactly one user.
- One habit can have many entries (one for each day), and each entry belongs to exactly one habit.
- If a user is deleted, their habits and entries are deleted too (`ON DELETE CASCADE`).

## Example: The Screen Time Habit

**Habit:** name = "Reduce screen time", type = `amount`, unit = `minutes`, direction = `down`.

| entry_date | value |
|---|---|
| 2026-12-26 | 180 (3h 00m) |
| 2026-12-27 | 175 (2h 55m) |

From these two rows the app can work out: "Today you did 2h 55m, which is 5 minutes better than yesterday." Nothing extra needs to be stored.

## Design Decisions

- **Store time as whole minutes.** Storing 175 is simpler and safer than storing 2.55 hours, which is confusing (2.55 hours is not 2h 55m).
- **Calculated values are not stored.** "Better than yesterday", weekly averages, and the suggested target for tomorrow are worked out from the entries when needed. This keeps the data consistent.
- **Archive instead of delete.** Archiving a habit keeps the old progress charts intact.
- **One flexible `entries` table.** Both tick habits and number habits use the same table, so the code stays simple.

## Later Versions

Reminder settings arrive in Release 3. The garden is worked out from entries, so it needs no table. Ready-made habits are part of the app, not the database.

## Decisions on Open Questions

- **Past entries are allowed.** A user can log or edit an entry for any day up to today (not future days). The unique rule (one entry per habit per day) means logging a day that already exists updates it instead of creating a duplicate.
- **The "beat yesterday" step is 1%.** For `amount` habits, the suggested target for the next day is 1% better than the last logged value. For a `down` habit (like screen time) it is 1% less, and for an `up` habit it is 1% more. Example: 180 minutes becomes about 178 minutes (180 x 0.99 = 178.2, rounded to the nearest minute). If the rounded number would be the same as yesterday's, the app uses at least a 1-minute step.
- **If yesterday has no entry**, the app compares against the most recent earlier entry instead.
- **Tick and number habits share one `entries` table.** Goals now have their own `goals` table, because a goal such as "Read one book" is not always a habit. A goal can link to a habit and count its days.
