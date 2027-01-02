# Putting Habitat online for free

Good for showing the project and for a few testers. Not for strangers' real diaries yet: the [launch checklist](launch-checklist.md) is not finished.

| Part | Service | Free plan |
|---|---|---|
| The app | [Render](https://render.com/docs/free) | 750 hours a month. Sleeps after 15 quiet minutes, then needs about a minute to wake up. |
| The database and photos | [Neon](https://neon.com/docs/introduction/plans) | 1 GB. Can go back 6 hours if something is deleted by mistake. |
| Emails | [Brevo](https://www.brevo.com/features/email-api/) | 300 a day |

Plans were checked on 2 January 2027 and can change.

## Steps

1. **Neon.** Sign up, make a project in Singapore with Postgres 17, press **Connect** and copy the address that starts with `postgresql://`. It holds a password, so paste it only into Render.
2. **Brevo** (can wait). Sign up, confirm a sender address, and make an API key.
3. **Render.** Sign up with GitHub, choose **New**, then **Blueprint**, and pick this repository. Render reads [render.yaml](../render.yaml) and asks for three values:
   - `DATABASE_URL`: the address from Neon
   - `BREVO_API_KEY`: the key from Brevo, or empty
   - `MAIL_FROM`: `Habitat <the sender address>`, or empty
4. Open the address Render shows, ending in `onrender.com`.

New versions go online only when you press **Manual Deploy** on Render.

## Good to know

- **Without Brevo**, Habitat works but sends no emails, so a forgotten password can't be reset.
- **With a Gmail sender**, Brevo replaces the address with its own, and messages may land in spam. Your own domain name solves this, but costs money each year.
- **Photos** are kept in the database, with 30 MB for each person, because Render's free plan forgets files.
- **Backups** are not included. Use "Download everything" in Habitat for your own copy.
- **Visitor limits.** `TRUST_PROXY` tells Habitat how many of Render's computers stand in front of it. Check it after the first deploy: if the number is too low, all visitors share one limit on wrong passwords.
