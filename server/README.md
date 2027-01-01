# Habitat server

Checks who people are and keeps their accounts. Needs Docker Desktop and Node 22.12 or newer.

## Start it

Run these from the project's main folder.

1. Open Docker Desktop.
2. First time only: copy `server/.env.example` to `server/.env`, choose a password in it, then run `npm install` in both `server` and `client`.
3. Start the database and the pretend inbox: `docker compose --env-file server/.env up -d`
4. Start the server: `npm --prefix server run dev`
5. In another terminal, start the screens: `npm --prefix client run dev -- --port 5199`

- Habitat: http://localhost:5199
- Emails sent by Habitat: http://localhost:8225 (nothing leaves this computer)

To stop the database, run `docker compose --env-file server/.env stop`. The accounts are kept.

## Test it

`npm --prefix server test` uses a separate database whose name ends in `_test`, and empties it every time.

## Photos

Photos are kept as files in `server/photos`, which Git ignores. Set `PHOTO_FOLDER` to keep them somewhere else. The database only remembers whose they are, so a backup needs both.

- A photo is drawn again when it arrives. This removes hidden details, such as the place, and limits the longest side to 2000 px.
- Only its owner can open it, and only while logged in.
- Once no page uses it for 7 days, it is deleted. Pages in the bin still count as using it.

## Lock, download and delete

- With a PIN set, the server answers 423 for journal content until the device is unlocked. New private addresses need `requireOpen`, and `test/doors.test.js` fails if one is missing.
- A download is made while it is sent and is never kept on the server.
- Deleting an account removes its rows at once. Its photo files follow right after, or within the hour if one can't be deleted yet.

## Before it goes online

The full list is in the [launch checklist](../docs/launch-checklist.md).

- Use HTTPS in `APP_URL`, which also makes the cookie HTTPS-only.
- Tell Express about the hosting company's proxy, so the limit on wrong tries counts each visitor separately.
- Use a real email service.
- Put photos in private storage that is backed up. `src/photos/store.js` is the only file to change.
- Each account can store 500 MB of photos. Limit its other content too, such as the number of pages.
