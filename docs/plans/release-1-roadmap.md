# Release 1 roadmap

Release 1 is built in seven steps. Each ends with something that can be used and tested, and gets its own detailed plan just before it starts, so lessons from one step improve the next.

| Step | What you can do at the end | Requirements |
|---|---|---|
| 1. [Page editor trial](2027-01-01-page-editor-trial.md) | Decorate a real page on a laptop and use it on a phone. Saved only on that device. | Trial of FR-15 to FR-22, FR-26, FR-29 to FR-31 |
| 2. Accounts | Sign up, log in and reset a password on a real server and database | FR-01 to FR-04, FR-08 |
| 3. Journals and pages | Create journals, add pages and have them saved to the account | FR-09 to FR-14, FR-26 to FR-28 |
| 4. Habits, mood, goals and Today | Log a real day | FR-32 to FR-46 |
| 5. Progress | See heat maps, recaps and trends | FR-50 to FR-58 |
| 6. Full customizing and diary | Use ten themes (done early, after step 3), 60 stickers, photos, lettering and diary pages | FR-15 to FR-25, FR-29 to FR-31, FR-47 to FR-49 |
| 7. Privacy and launch check | Lock, export and delete, then test with real people | FR-05 to FR-07, all NFRs |

**Left from step 2:** the server already stores time zone, first day of week and text size (FR-08), but the account screen offers only name and less movement. The others get a control when the screens that use them exist (steps 4 and 5). 

**Left from step 3:** habit marks are still samples kept in the browser until step 4. Diary and mood pages join the gallery in steps 4 and 6. Photos are kept inside the page until they get private storage in step 6.

## Why this order

- **The editor is first** because it is the hardest part, and the look is what attracts people. If our approach doesn't feel good, we find out before building around it.
- **Accounts come before journals** so saved work always has an owner.
- **Themes and stickers are finished later** because the artwork can be prepared while steps 2 to 5 are built.

## Needed along the way

| Before step | Needed |
|---|---|
| 2 | PostgreSQL. It isn't installed on this computer, but Docker is, so it can run there. |
| 6 | A decision on who draws or buys the final artwork |
| 7 | At least five testers from the main audience |
