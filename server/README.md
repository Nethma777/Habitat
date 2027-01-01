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

## Before it goes online

- Use HTTPS in `APP_URL`, which also makes the cookie HTTPS-only.
- Tell Express about the hosting company's proxy, so the limit on wrong tries counts each visitor separately.
- Use a real email service.
- Limit how much one account can store.
