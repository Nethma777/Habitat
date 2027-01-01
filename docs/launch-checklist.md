# Launch checklist

What must be true before strangers write their diaries in Habitat. Checked on 1 January 2027, on one computer.

## Done and checked

| What | How it was checked |
|---|---|
| Every private address refuses visitors who aren't logged in, and refuses a locked journal | An automated test reads the list of addresses from the code, so a new one can't be forgotten |
| One person can't open another person's pages or photos | Automated tests |
| PIN: 4 to 6 digits, five tries, 5 quiet minutes | Automated tests and a real browser |
| Download: a ZIP that opens without Habitat | Automated tests, and its pages were read |
| Deleting an account: password needed, login stops at once, photo files go too | Automated tests. Everything except the photo files was also tried in a real browser. |
| Larger text on 320 and 390 px wide screens | Nothing is cut off on Today, Progress, Journals and Account |
| Speed with 50 people at once, each doing something about once a second | 95% of ticks answered within 255 ms, goal 300 ms (NFR-02) |

The speed goal is met at a normal pace only. When the same 50 people send requests without any pause, 95% of ticks take up to 624 ms. The test ran on the same computer as the server and the database, so measure again on the real hosting.

## Before the first testers

- [ ] Choose hosting for the server, database and photos, in a fitting country
- [ ] Use HTTPS everywhere, with `APP_URL` starting with `https://`
- [ ] Tell Express about the hosting company's proxy, so limits count each visitor separately
- [ ] Send browser security headers with the pages, such as a content security policy
- [ ] Use a real email service, and check that its messages don't land in spam
- [ ] Put photos in private storage
- [ ] Encrypt the database, photos and backups in storage (NFR-04)
- [ ] Back up the database and photos together every day, and delete backups after 30 days (FR-07)
- [ ] Practise restoring a backup once. After restoring, delete again any account that was deleted since that backup.
- [ ] Try it on a real iPhone and a real Android phone

## With five testers

- [ ] Logging five habits and a mood takes under 60 seconds (NFR-10)
- [ ] They can find the PIN, the download and the text size without help
- [ ] Someone who uses a screen reader tries a full day (NFR-09)
- [ ] Today opens within 2.5 seconds on a mid-range phone with 4G (NFR-01)

## Before everyone can join

- [ ] Someone who didn't build Habitat reviews its security (NFR-06)
- [ ] Privacy notice and terms, with advice for the launch country
- [ ] An uptime monitor (NFR-12)
- [ ] The name "Habitat" is free to use
- [ ] A limit on other content per account, such as the number of pages
