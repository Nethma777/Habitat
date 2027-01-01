# 5. Diagrams

These diagrams appear as pictures on GitHub.

## 1. Habitat and the world around it

```mermaid
flowchart LR
    V[Visitor] -->|looks around, signs up| H((Habitat))
    M[Member] -->|writes, decorates, logs| H
    H -->|pages, heat maps, recaps| M
    O[Operator] -->|keeps it running| H
    H -->|confirm and reset messages| E[Email service]
    E --> M
```

## 2. What people can do

```mermaid
flowchart LR
    V[Visitor]
    M[Member]
    subgraph R1[Release 1]
        A([Sign up and log in])
        B([Create journals and pages])
        C([Customize and decorate])
        D([Log habits and mood])
        E([Set goals])
        F([Write a diary])
        G([See heat maps and recaps])
        H([Lock, export or delete])
    end
    subgraph R2[Release 2]
        I([Use 16 more page types])
        J([Draw by hand])
        K([Reuse a page design])
    end
    subgraph R3[Release 3]
        L([Grow a garden])
        N([Get gentle reminders])
        P([Share a card])
    end
    V --> A
    M --> B & C & D & E & F & G & H
    M --> I & J & K
    M --> L & N & P
```

## 3. How a page is built

Sections hold real information. Decorations sit above them, so decorating never changes the counting.

```mermaid
flowchart TB
    subgraph Page
        direction TB
        D[Top: decorations<br/>stickers, tape, notes, photos, drawings]
        S[Middle: sections<br/>habits, mood, goals, writing, lists]
        P[Bottom: paper and theme<br/>dots, lines, colour, art]
        D --- S --- P
    end
    S <-->|reads and updates| T[(Tracking history<br/>habits, entries, moods, goals)]
    T --> HM[Heat maps and recaps]
```

## 4. Screens

```mermaid
flowchart TD
    W[Welcome] --> SU[Sign up]
    W --> LI[Log in]
    SU --> FJ[Create first journal]
    FJ --> T[Today]
    LI --> T
    T --> HA[Your habits]
    T --> OD[An earlier day]
    T --> SH[My journals]
    T --> PR[Progress]
    T --> ST[Settings]
    SH --> JO[Journal contents]
    JO --> PG[Page]
    JO --> GA[Page gallery]
    JO --> BN[Bin]
    GA --> PG
    PG --> DE[Decorate]
    DE --> PG
    PR --> HM[Week, month, year]
    T --> RC[Recap of a finished period]
    PR --> RC
    ST --> PI[PIN]
    ST --> EX[Export or delete]
```

Today, My journals, Progress and Settings are always one tap away.

## 5. System parts

```mermaid
flowchart TB
    subgraph Device[Phone or laptop browser]
        UI[React app]
        LS[(Changes not saved yet)]
        UI <--> LS
    end
    subgraph Server[Node.js and Express]
        API[API and ownership checks]
        AU[Accounts and PIN]
        JO[Journals and pages]
        TR[Habits, moods, goals]
        CA[Calculation rules]
        PH[Photo cleaning]
        JB[Timed jobs<br/>bin, unused photos, deletion]
        API --> AU & JO & TR & PH
        TR --> CA
    end
    UI <-->|HTTPS| API
    AU & JO & TR & JB --> DB[(PostgreSQL)]
    PH & JB --> FS[(Private photo storage)]
    AU --> EM[Email service]
```

## 6. Data model

Habits, entries, moods and goals belong to the person, not to a page. That is why a page can be redesigned or removed without losing history.

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : has
    USERS ||--o{ EMAIL_TOKENS : receives
    USERS ||--o{ JOURNALS : owns
    USERS ||--o{ HABITS : tracks
    USERS ||--o{ MOODS : logs
    USERS ||--o{ GOALS : sets
    USERS ||--o{ PHOTOS : uploads
    USERS ||--o{ IMPORTANT_DATES : remembers
    USERS ||--o{ SAVED_DESIGNS : saves
    JOURNALS ||--o{ PAGES : contains
    PAGES ||--o{ LETTERS : holds
    HABITS ||--o{ ENTRIES : has
    HABITS |o--o{ GOALS : counts
    PHOTOS }o--o{ PAGES : appears_in

    USERS {
        int id PK
        text name
        text email UK
        text password_hash
        text pin_hash
        int pin_tries
        timestamp email_confirmed_at
        timestamp age_checked_at
        text time_zone
        text week_start
        text text_size
        boolean reduced_motion
        date recaps_seen
        timestamp created_at
    }
    SESSIONS {
        int id PK
        int user_id FK
        text token_hash UK
        timestamp unlocked_until
        timestamp last_used_at
    }
    EMAIL_TOKENS {
        int id PK
        int user_id FK
        text purpose
        text token_hash UK
        timestamp expires_at
        timestamp used_at
    }
    JOURNALS {
        int id PK
        int user_id FK
        text name
        int year
        text cover
        text theme
        boolean is_archived
    }
    PAGES {
        int id PK
        int journal_id FK
        text page_type
        text title
        int month
        date page_date
        int position
        jsonb content
        int version
        timestamp removed_at
    }
    PHOTOS {
        int id PK
        int user_id FK
        text storage_key
        int bytes
        int width
        int height
        timestamp unused_since
    }
    HABITS {
        int id PK
        int user_id FK
        text name
        text color
        text type
        text unit
        text direction
        int target_value
        boolean suggestions_on
        date start_date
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
    MOODS {
        int id PK
        int user_id FK
        date mood_date
        text mood
        text note
    }
    GOALS {
        int id PK
        int user_id FK
        int habit_id FK
        int carried_from FK
        text title
        text category
        text period
        date start_date
        date end_date
        int target_days
        timestamp completed_at
    }
    FILES_TO_DELETE {
        text storage_key PK
    }
    LETTERS {
        int id PK
        int page_id FK
        text body
        date opens_on
    }
    IMPORTANT_DATES {
        int id PK
        int user_id FK
        text title
        date event_date
        boolean repeats_yearly
    }
    SAVED_DESIGNS {
        int id PK
        int user_id FK
        text name
        jsonb layout
    }
```

**Rules the database enforces**

- One entry per `habit_id` and `entry_date`. One mood per `user_id` and `mood_date`.
- Deleting a person deletes everything they own. Deleting a habit deletes its entries. Its linked goals stay, but stop counting.
- `content` holds a page's style, sections and decorations together, because a page is always opened and saved as a whole. Until photo storage arrives in step 6, photos are inside it too.
- `month` is a number from 1 to 12 in the journal's year, or empty for the general section. `page_date` is used by diary pages, whose month always matches it.
- A page stores only the number of a photo. `unused_since` is set while no page shows the photo, and after 7 days it is deleted.
- `unlocked_until` matters only for someone with a PIN. After that moment the server refuses journal content on that device until it is unlocked.
- `files_to_delete` belongs to nobody. It lists the photo files of deleted accounts until each file is really gone.
- Writing is stored as a tree of known parts (lines, headings, lists, bold and italic), never as web page code.
- `carried_from` is the older goal this one was copied from. A goal can be brought along only once.
- `completed_at` is only for goals ticked by hand. Linked goals are calculated.
- `recaps_seen` on users is the day up to which finished periods were already offered.
- `LETTERS`, `IMPORTANT_DATES` and `SAVED_DESIGNS` arrive with Release 2.
- Lists, books, money lines and similar page information live in the page's sections, because nothing outside that page counts them.
- A section that shows tracked data stores only which habits, goals or dates to show.
- Email and reset links need a small table of one-time codes, left to the builder. Release 3 adds reminder settings.

This extends the first [data model](../Data-model.md). `is_archived` on habits becomes `archived_on`, so old heat maps know which habits were active.

## 7. Logging a habit

```mermaid
sequenceDiagram
    actor M as Member
    participant A as App
    participant S as Server
    participant D as Database
    M->>A: Taps today's petal
    A->>A: Shows it filled at once
    A->>S: Save habit, date, value
    S->>S: Is it theirs? Is it today or earlier?
    alt Allowed
        S->>D: Add or update the entry
        D-->>S: Saved
        S-->>A: New comparison and goal progress
        A-->>M: Encouraging message
    else Not allowed
        S-->>A: Reason
        A-->>M: Puts petal back and explains
    else No connection
        A->>A: Keeps the change on the device
        A-->>M: Not saved yet
        A->>S: Tries again when online
    end
```

## 8. Saving a page used on two devices

```mermaid
sequenceDiagram
    actor M as Member
    participant L as Laptop
    participant S as Server
    M->>L: Moves a sticker
    L->>S: Save page, based on version 7
    alt Server also has version 7
        S-->>L: Saved as version 8
        L-->>M: Saved
    else Phone already saved version 8
        S-->>L: Newer version exists
        L-->>M: Keep this version or load the other?
    end
```

## 9. Life of a page

```mermaid
stateDiagram-v2
    [*] --> Active: Added
    Active --> Bin: Removed
    Bin --> Active: Restored
    Bin --> Deleted: After 30 days
    Deleted --> [*]
```

## 10. Life of a letter to future me

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Sealed: Choose a date and seal
    Sealed --> Ready: Date arrives
    Ready --> Opened: Member opens it
    Draft --> Deleted
    Sealed --> Deleted
    Opened --> Deleted
    Deleted --> [*]
```

## 11. Choosing a heat map colour for a habit

```mermaid
flowchart TD
    A{Is the day in the future?} -->|Yes| F[Empty outline]
    A -->|No| B{Anything logged?}
    B -->|No| L0[Pale]
    B -->|Yes| C{Tick or amount?}
    C -->|Tick| D{Done?}
    D -->|Yes| L3[Strong]
    D -->|No| L0
    C -->|Amount| Z{More is better,<br/>and value is 0?}
    Z -->|Yes| L0
    Z -->|No| E{Has a target?}
    E -->|Yes| G{How close to target?}
    G -->|Reached| L3
    G -->|Close| L2[Medium]
    G -->|Far| L1[Light]
    E -->|No| H{Compared with last entry?}
    H -->|Better| L3
    H -->|Same or first| L2
    H -->|Otherwise| L1
```

## 12. Releases

```mermaid
flowchart LR
    R1[Release 1<br/>A beautiful journal that tracks] --> R2[Release 2<br/>Every kind of journal] --> R3[Release 3<br/>Reasons to come back]
```
