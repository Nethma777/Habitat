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

**Left from step 2:** the server already stores time zone, first day of week and text size (FR-08). Time zone and first day of week got a control in step 4, and text size in step 7.

**Left from step 3:** diary and mood pages were to join the gallery in step 6. Both are done, and so is private storage for photos. Photos added before step 6 stay inside their page and still open.

**Left from step 4:** a page shows all active habits. Choosing only some came in step 6. Changing the first day of the week changes calendars at once, but only new weekly goals.

**Left from step 5:** a period older than the last one is found by stepping back with the links, with no list of all recaps.

**Left from step 6:** changing a theme keeps the stickers already on the page.

**Left from step 7:** the lock, download and account deletion are built. The launch check is not finished: testing with real people, hosting, backups and a security review by someone else are in the [launch checklist](../launch-checklist.md).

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
