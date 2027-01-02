# Putting Habitat online for free

Good for showing the project and for a few testers. Not for strangers' real diaries yet: the [launch checklist](launch-checklist.md) is not finished.

| Part | Service | Free plan |
|---|---|---|
| The app | [Vercel](https://vercel.com/docs/plans/hobby) | For personal projects that make no money. Over a limit, the feature stops for a while. |
| The database and photos | [Neon](https://neon.com/docs/introduction/plans) | 1 GB. Can go back 6 hours if something is deleted by mistake. |
| Emails | [Brevo](https://www.brevo.com/features/email-api/) | 300 a day |

Plans were checked on 2 January 2027 and can change. Vercel did not ask for a card that day.

## Steps

1. **Neon.** Sign up, make a project in Singapore with Postgres 17, press **Connect** and copy the address that starts with `postgresql://`. It holds a password, so paste it only into Vercel.
2. **Brevo** (can wait). Sign up, confirm a sender address, and make an API key.
3. **Vercel.** Sign up with GitHub on the Hobby plan and import this repository. Leave **Root Directory** empty, so Vercel finds [vercel.json](../vercel.json).
4. In the project, open **Environment Variables**. Add these for **Production** only:
   - `DATABASE_URL`: the address from Neon
   - `BREVO_API_KEY` and `MAIL_FROM` (such as `Habitat <the sender address>`): only if you use Brevo
   - Tick **Enable access to System Environment Variables**. Habitat learns its own web address from them.
5. Deploy again. A changed setting only counts from the next deploy.

After that, every merge into `main` goes online by itself.

## How it works on Vercel

Vercel starts a server when someone visits, and may pause it after the answer. So Habitat keeps nothing in the server itself:

- **Photos** are in the database, with 30 MB for each person. `PHOTO_SPACE_MB` changes this.
- **Counts of wrong passwords** are in the database too, so every server sees the same count. They are scrambled and cleared after 15 minutes, at the next cleaning.
- **Cleaning up** (old sessions, the bin, unused photos) happens when someone visits, at most once an hour for each server. With no visitors, old things wait.
- **Big photos** are made smaller on the phone first, because Vercel takes at most 4.5 MB at a time.

## Good to know

- **Without Brevo**, Habitat works but sends no emails, so a forgotten password can't be reset.
- **With a Gmail sender**, Brevo replaces the address with its own, and messages may land in spam. Your own domain name solves this, but costs money each year.
- **Test copies.** Vercel also makes a copy for each pull request. It has no database address, so it shows the screens but can't log in. That is on purpose: a test copy should never touch real diaries.
- **Backups** are not included. Use "Download everything" in Habitat for your own copy.

## Another way: Render

[render.yaml](../render.yaml) runs Habitat as one ordinary server on [Render](https://render.com/docs/free). On 2 January 2027 Render asked for a bank card, also for its free plan.
