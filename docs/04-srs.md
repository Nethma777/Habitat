# 4. Software requirements specification (SRS)

## 4.1 Purpose

This document says exactly what Habitat must do. It is for whoever builds or tests it. "Must" is required. "Should" is important but can follow. Release and priority come from the linked [user story](03-user-stories.md).

## 4.2 Overview

Habitat is a responsive web app with a React front end, a Node.js and Express server, a PostgreSQL database and separate photo storage. See the [diagrams](05-diagrams.md).

| Kind of user | Can do |
|---|---|
| Visitor | See the welcome page and a sample journal, sign up, log in |
| Member | Use everything, but only with their own data |
| Operator | Keep the service running. Has no screen for reading journals. |

**Supported:** the latest two versions of Chrome, Edge, Firefox and Safari, on screens from 360 px wide.

## 4.3 Functional requirements

### Account

| ID | Requirement | Story |
|---|---|---|
| FR-01 | Sign-up must ask for name, email, password (at least 10 characters) and date of birth. It must use the date only to check the person is 13 or over, then store the check result and not the date. | US-01 |
| FR-02 | The system must send an email confirmation link valid for 24 hours. Until confirmed, a member can use Habitat but sees a reminder. | US-01 |
| FR-03 | Members must be able to log in, log out, and end all sessions. Sessions end after 30 days without use. | US-02 |
| FR-04 | Password reset links must work once, last one hour, and end all other sessions when used. | US-02 |
| FR-05 | Members should be able to set a 4 to 6 digit PIN. While locked, the server must refuse journal content. The lock starts on reopening and after 5 minutes without activity. Five wrong tries require the password. | US-03 |
| FR-06 | Export must create a ZIP with readable HTML pages, all data as JSON, and photos. The download must require login and an open lock. It is made while downloading and never stored, so no link stays behind. | US-04 |
| FR-07 | Account deletion must require the password, remove access at once, delete live data within 24 hours and leave backups within 30 days. | US-05 |
| FR-08 | Settings should include name, time zone, first day of week (Monday or Sunday), text size and reduced motion. | US-06 |

### Journals and pages

| ID | Requirement | Story |
|---|---|---|
| FR-09 | Members must be able to create, rename, re-cover, archive and delete several journals. | US-07 |
| FR-10 | A page must belong to one journal and either one month or the general section. | US-08 |
| FR-11 | The gallery must show each available page type in the journal's current theme. | US-08 |
| FR-12 | Members must be able to rename, reorder, move, copy and remove pages. Removed pages stay in the bin for 30 days, then are deleted. | US-09 |
| FR-13 | Copying a page must copy its writing and decorations, but never duplicate habit, mood or goal records. | US-09 |
| FR-14 | Each journal must have an automatic contents list and next and previous controls. | US-10 |

### Customizing

| ID | Requirement | Story |
|---|---|---|
| FR-15 | Each page must offer dotted, lined, grid and plain paper in a choice of colours. | US-11 |
| FR-16 | Release 1 must include ten themes, each with its own cover. A theme can apply to a journal, and a page can override it. | US-12 |
| FR-17 | Members must be able to change title lettering, body lettering and colours on a page. Only combinations that meet NFR-08 are offered. | US-12 |
| FR-18 | Sections must be addable, renameable, removable, reorderable, and full or half width. A page grows longer if its content does not fit. | US-13 |
| FR-19 | Removing a section that holds writing must ask for confirmation. Removing a tracking section must not remove the tracked data. | US-13 |
| FR-20 | Stickers, tape, notes, labels and photos must sit in a layer above the sections. Each can be moved, resized, rotated, layered, copied and deleted. | US-14 |
| FR-21 | A decoration must not block use of a section outside decorating mode. | US-14 |
| FR-22 | The decorating tools must also work by keyboard: arrow keys to move, and controls for size, angle and order. | US-14 |
| FR-23 | Release 1 must include at least 60 stickers and 15 tapes, sorted by theme and searchable. | US-14 |
| FR-24 | Photo upload must accept JPG, PNG, WebP and HEIC up to 10 MB. The system must check the real file type, remove hidden details such as location, and shrink the longest side to 2000 px. | US-15 |
| FR-25 | Each member must have a photo limit, first set at 500 MB, and see a clear message before reaching it. | US-15 |
| FR-26 | Changes must save automatically within 2 seconds after the person pauses, showing "Saving", "Saved" or "Not saved yet". | US-16 |
| FR-27 | Unsaved changes must be kept on the device and retried when the connection returns. | US-16 |
| FR-28 | If a page was changed on another device, the system must not overwrite it silently. It must offer to keep this version or load the other one. | US-16 |
| FR-29 | Undo and redo must cover at least 50 page edits while the page is open. | US-16 |
| FR-30 | Screens narrower than 768 px must open pages in Daily view: one column of sections with theme art, without free decorations. | US-17 |
| FR-31 | Page view must show the full page with every decoration in its saved position on any screen, with zoom. On a phone it must allow adding, moving, resizing and rotating decorations. | US-17 |

### Habits

| ID | Requirement | Story |
|---|---|---|
| FR-32 | A habit must have a name, colour, type (`check` or `amount`) and start date. An amount habit also has a unit and direction (`up` or `down`), with an optional target. | US-18 |
| FR-33 | Habits belong to the member, not to a page. The same habit can appear in several journals with one shared history. | US-18 |
| FR-34 | The system should offer editable ready-made habits, including sleep, water and exercise. It must not suggest weight or calorie habits. | US-19 |
| FR-35 | One tap must mark a tick habit, and another tap must clear it. | US-20 |
| FR-36 | Amounts must be whole numbers of 0 or more. Time is stored in minutes and shown in hours and minutes. | US-20 |
| FR-37 | The system must store at most one entry per habit per day, and must reject days after today in the member's time zone. | US-20 |
| FR-38 | An entry can have a note of up to 500 characters. | US-20 |
| FR-39 | For an amount habit, the suggested target must follow rule C-1 and can be changed or turned off. | US-21 |
| FR-40 | After logging an amount, the system must compare it with the most recent earlier entry in encouraging words. | US-21 |
| FR-41 | Archiving a habit must hide it from daily screens and keep its history. Deleting must ask for confirmation and remove its entries. | US-22 |

### Mood, goals and Today

| ID | Requirement | Story |
|---|---|---|
| FR-42 | Members must be able to store one mood per day (great, good, okay or hard), with an optional note of up to 500 characters. FR-37's date rule applies. | US-23 |
| FR-43 | A goal must have a title, a category and a week, month or year. Categories can be edited. | US-24 |
| FR-44 | An unfinished goal can be copied to the next period. The original stays in its own period. | US-24 |
| FR-45 | A goal can link to one habit and a number of days. Progress follows rule C-4. | US-25 |
| FR-46 | The Today screen must show active habits, mood, current goals and a way to write. It must be the first screen after login. | US-26 |

### Writing

| ID | Requirement | Story |
|---|---|---|
| FR-47 | Writing sections must support bold, italic, headings, lists and all Unicode text, up to 50,000 characters each. | US-27 |
| FR-48 | A diary page must have a date, and a day can have several diary pages. | US-27 |
| FR-49 | Diary pages should offer prompts that can be changed, skipped or removed. | US-28 |

### Progress

| ID | Requirement | Story |
|---|---|---|
| FR-50 | The week heat map must show each habit across seven days. | US-29 |
| FR-51 | The month heat map must show a calendar of that month. | US-30 |
| FR-52 | The year heat map must show every day of the year on one screen: a row for each month on a laptop, a column for each month on a phone. | US-31 |
| FR-53 | Each heat map must support one habit, all habits or mood, using rules C-2 and C-3. Habit maps use light to dark shades of one colour. | US-29, US-30, US-31 |
| FR-54 | Future days must look different from days with nothing logged. Each day must show its date and value as text when opened. | US-29, US-30, US-31 |
| FR-55 | Heat maps must be available on the Progress screen. Month and year maps are also page sections, and the habit section covers the week. | US-29, US-30, US-31 |
| FR-56 | Recaps must be available for each finished week, month and year that has data, and be offered once when the member next opens Habitat. | US-32 |
| FR-57 | A recap must show days with any habit logged, best day (rule C-5), mood counts, finished goals and a comparison with the previous period. If this period was lower, it must use neutral words. | US-32 |
| FR-58 | Amount habits should have a line chart with the target and best day. Gaps are left as gaps, not drawn as zero. | US-33 |

### Release 2 pages and tools

| ID | Requirement | Story |
|---|---|---|
| FR-59 | The calendar must show important dates, with optional yearly repeat. Today must show those in the next 7 days. 29 February repeats on 28 February in other years. | US-34 |
| FR-60 | The weekly planner must hold to-dos per day, and let unfinished ones be moved. | US-35 |
| FR-61 | The gratitude page must hold dated lines. | US-36 |
| FR-62 | The reflection page must offer editable questions and can show that month's recap. | US-37 |
| FR-63 | List pages must support adding, ticking, editing and reordering items. | US-38 |
| FR-64 | The brain dump page must open ready for typing. | US-39 |
| FR-65 | The scrapbook page must start with replaceable photo frames and paper scraps. | US-40 |
| FR-66 | The quotes page must hold a quote and an optional source. | US-41 |
| FR-67 | The reading log must hold title, author, status (to read, reading, finished) and a rating from 1 to 5. | US-42 |
| FR-68 | The travel page must include trip dates, plans, a packing list and memories. | US-43 |
| FR-69 | The money page must hold dated amounts by category and savings goals, and total them exactly in one chosen currency. | US-44 |
| FR-70 | The meal planner must hold meals per day and recipes, with no calorie fields. | US-45 |
| FR-71 | The study page must hold exams, grades and study hours. Hours can come from a linked habit. | US-46 |
| FR-72 | The vision board must allow photos and words to be arranged freely. | US-47 |
| FR-73 | A sealed letter's text must not be sent to the browser before its opening date. It cannot be edited while sealed, but can be deleted. An export includes it, after a warning. | US-48 |
| FR-74 | The playlist page should hold song, artist and an optional web link. | US-49 |
| FR-75 | Drawing must support pen, highlighter, eraser, colour, thickness and undo, by touch, pen or mouse. | US-50 |
| FR-76 | A saved design must copy sections, theme, drawings and decorations, but not writing, entries, photos or text on notes. | US-51 |

### Release 3

| ID | Requirement | Story |
|---|---|---|
| FR-77 | The garden must grow from days with at least one habit done. It must never shrink or die. | US-52 |
| FR-78 | Reminders must be off by default, sent at the member's chosen local time, easy to stop, and free of private content. | US-53 |
| FR-79 | A share card must be created as an image only after a preview. Habit names, notes and moods are hidden by default. | US-54 |
| FR-80 | Habitat must be installable on supported phones. | US-55 |

## 4.4 Calculation rules

**C-1. Suggested target.** Take the most recent entry before today. Multiply by 0.99 for `down` or 1.01 for `up`, then round. If rounding gives the same number, move by 1 instead. Never go below 0. Stop suggesting improvement once the habit's own target is reached, and suggest keeping to the target. With no earlier entry, use the target if there is one, or suggest nothing.

> Example: 180 minutes of screen time suggests 178. With a target of 120, a last entry of 110 suggests 120.

**C-2. Colour level for one habit on one day.**

| Level | Tick habit | Amount, more is better | Amount, less is better |
|---|---|---|---|
| 0, pale | Not done or nothing logged | 0 or nothing logged | Nothing logged |
| 1, light | Not used | Under 50% of target | More than 25% over target |
| 2, medium | Not used | 50% to 99% of target | Up to 25% over target |
| 3, strong | Done | Target reached | At or under target |

If an amount habit has no target, compare it with the most recent earlier entry: better is level 3, the same is level 2, and otherwise level 1. The first entry is level 2. For "more is better", 0 is always level 0. If a "less is better" target is 0, then 0 is level 3 and anything else is level 1.

**C-3. Colour level for all habits on one day.** Count habits that were active that day, meaning on or after the start date, and not after the archive date. Work out the share at level 3: none is 0, under 50% is 1, 50% to 99% is 2, and 100% is 3. Mood maps show a colour and a symbol for each mood, not a level.

**C-4. Linked goal.** Count the days at level 3 for that habit inside the goal's dates. The goal is finished when the count reaches the chosen number, and updates if past entries change.

**C-5. Best day.** For a period, the day with the most habits at level 3. For an amount habit, the highest or lowest number, depending on direction. If days tie, show the most recent.

**C-6. Changed targets.** A new target applies to all days when heat maps are drawn. The app tells the member this when they change it.

## 4.5 Data requirements

- Calculated results, such as levels, recaps and suggestions, are worked out when needed and not stored.
- Dates for entries and moods are calendar dates without a time, based on the member's time zone. Later time zone changes do not move old entries.
- Money is stored in the currency's smallest unit as a whole number.
- Every record belongs to one member, directly or through its parent. The server checks this on every request.
- Backups are made daily, kept for 30 days and tested by restoring one before launch.

The full data model is in the [diagrams](05-diagrams.md#6-data-model).

## 4.6 Quality requirements

| ID | Area | Requirement | How to check |
|---|---|---|---|
| NFR-01 | Speed | Today is usable within 2.5 seconds on a mid-range phone with 4G | Browser performance test |
| NFR-02 | Speed | Ticking a habit shows at once, and the server answers within 300 ms for 95% of requests | Load test with 50 people at once |
| NFR-03 | Speed | Moving a decoration stays smooth on a page with 100 decorations | At least 50 frames per second on a mid-range laptop |
| NFR-04 | Security | All traffic uses HTTPS. Passwords and PINs are stored with Argon2id. The database, photos and backups are encrypted in storage. | Configuration review |
| NFR-05 | Security | No member can open another member's data, including photos by direct link | Automated tests for every endpoint |
| NFR-06 | Security | Login, reset, PIN and upload have rate limits. Written content is cleaned before display. Cookies are secure and protected from cross-site requests. | Security review before launch |
| NFR-07 | Privacy | No advertising trackers. Journal content never appears in logs or usage counts. | Log and network review |
| NFR-08 | Accessibility | Meets WCAG 2.2 level AA, including 4.5:1 text contrast and 3:1 for controls | Automated and manual checks |
| NFR-09 | Accessibility | Nothing depends only on colour, dragging or motion | Keyboard and screen reader test |
| NFR-10 | Ease | Logging five habits and a mood takes under 60 seconds | Timed test with five people |
| NFR-11 | Reliability | No confirmed "Saved" change is lost in a normal restart. A disaster loses at most 24 hours. | Restart and restore tests |
| NFR-12 | Reliability | Available 99% of each month after public launch | Uptime monitor |
| NFR-13 | Quality | Every calculation rule and permission check has automated tests | Test report |
| NFR-14 | Language | Any language can be written and displayed, even if the chosen handwriting font lacks its letters | Test with Sinhala, Tamil, Arabic and emoji |

## 4.7 From business need to software

| Business requirement | User stories | Functional requirements |
|---|---|---|
| BR-01 Private account and journals | US-01, US-02, US-06 to US-10 | FR-01 to FR-04, FR-08 to FR-14 |
| BR-02 Attractive pages | US-07, US-08, US-11 to US-17 | FR-09 to FR-11, FR-15 to FR-31 |
| BR-03 Customizing | US-11 to US-17, US-50, US-51 | FR-15 to FR-31, FR-75, FR-76 |
| BR-04 Quick tracking | US-18 to US-23, US-26 | FR-32 to FR-42, FR-46 |
| BR-05 Goals | US-24, US-25 | FR-43 to FR-45 |
| BR-06 Writing | US-27, US-28 | FR-47 to FR-49 |
| BR-07 Progress | US-29 to US-33 | FR-50 to FR-58 |
| BR-08 Encouraging | US-21, US-24, US-32 | FR-39, FR-40, FR-44, FR-57 |
| BR-09 Data control | US-03 to US-05 | FR-05 to FR-07 |
| BR-10 Many journal types | US-34 to US-49 | FR-59 to FR-74 |
| BR-11 Reasons to return | US-52 to US-55 | FR-77 to FR-80 |
