import { Router } from 'express';
import { transaction } from '../db.js';
import { isOldEnough, passwordProblem, readEmail, readPassword, readSettings, readSignup } from './fields.js';
import { createLimits } from './limits.js';
import { hashPassword, hashSecret, newSecret, passwordMatches } from './secrets.js';

const publicUser = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  emailConfirmed: row.email_confirmed_at !== null,
  timeZone: row.time_zone,
  weekStart: row.week_start,
  textSize: row.text_size,
  reducedMotion: row.reduced_motion,
  recapsSeen: row.recaps_seen,
});

const MAX_LINKS_PER_HOUR = 3;
const checkFields = (res, fields) => res.status(400).json({ error: 'Please check the marked fields.', fields });
const badLink = (res) => res.status(400).json({ error: 'This link has expired or was already used. Please ask for a new one.' });

const LINKS = {
  confirm: {
    hours: 24,
    subject: 'Confirm your email for Habitat',
    text: (name, link) => `Hi ${name},\n\nPlease confirm this is your email address:\n${link}\n\nThe link works for 24 hours. If you didn't join Habitat, you can ignore this email.`,
  },
  reset: {
    hours: 1,
    subject: 'Choose a new password for Habitat',
    text: (name, link) => `Hi ${name},\n\nChoose a new password here:\n${link}\n\nThe link works once, for one hour. If you didn't ask for this, you can ignore this email and your password stays the same.`,
  },
};

export function accountRoutes({ pool, mailer, appUrl, sessions, limits }) {
  const routes = Router();
  const { perAddress, perLogin } = createLimits(limits);

  async function emailLink(db, user, purpose) {
    const { hours, subject, text } = LINKS[purpose];
    const secret = newSecret();
    await db.query(
      'INSERT INTO email_tokens (user_id, purpose, token_hash, expires_at) VALUES ($1, $2, $3, now() + make_interval(hours => $4))',
      [user.id, purpose, hashSecret(secret), hours],
    );
    // After the # the code stays in the browser, out of web addresses that servers write down.
    return () =>
      mailer
        .send({ to: user.email, subject, text: text(user.name, `${appUrl}/#${purpose}?token=${secret}`) })
        .catch((error) => console.error('An email could not be sent:', error.code ?? error.name));
  }

  async function sendAnotherLink(user, purpose) {
    const { rows } = await pool.query(
      "SELECT count(*)::int AS sent FROM email_tokens WHERE user_id = $1 AND purpose = $2 AND created_at > now() - interval '1 hour'",
      [user.id, purpose],
    );
    if (rows[0].sent < MAX_LINKS_PER_HOUR) (await emailLink(pool, user, purpose))();
  }

  // Checks a link and marks it as used in one step, so it can never work twice.
  async function useLink(db, purpose, secret) {
    if (typeof secret !== 'string') return null;
    const { rows } = await db.query(
      `UPDATE email_tokens SET used_at = now()
       WHERE token_hash = $1 AND purpose = $2 AND used_at IS NULL AND expires_at > now() RETURNING user_id`,
      [hashSecret(secret), purpose],
    );
    return rows[0]?.user_id ?? null;
  }

  routes.post('/signup', perAddress, async (req, res) => {
    const { value, fields } = readSignup(req.body);
    if (Object.keys(fields).length) return checkFields(res, fields);
    if (!isOldEnough(value.birthDate)) {
      return res.status(403).json({ error: 'You need to be 13 or older to use Habitat. We have not saved your details.' });
    }
    const passwordHash = await hashPassword(value.password);
    const made = await transaction(pool, async (db) => {
      const { rows } = await db.query(
        `INSERT INTO users (name, email, password_hash, time_zone, age_checked_at) VALUES ($1, $2, $3, $4, now())
         ON CONFLICT (email) DO NOTHING RETURNING *`,
        [value.name, value.email, passwordHash, value.timeZone],
      );
      if (!rows.length) return null;
      await sessions.start(res, rows[0].id, db);
      return { user: rows[0], send: await emailLink(db, rows[0], 'confirm') };
    });
    if (!made) {
      const taken = 'This email already has an account. Log in instead.';
      return res.status(409).json({ error: taken, fields: { email: taken } });
    }
    made.send();
    res.status(201).json({ user: publicUser(made.user) });
  });

  routes.get('/me', sessions.requireUser, (req, res) => res.json({ user: publicUser(req.user) }));

  routes.patch('/me', sessions.requireUser, async (req, res) => {
    const { value, fields } = readSettings(req.body);
    if (Object.keys(fields).length) return checkFields(res, fields);
    const { rows } = await pool.query(
      `UPDATE users SET name = COALESCE($2, name), time_zone = COALESCE($3, time_zone), week_start = COALESCE($4, week_start),
         text_size = COALESCE($5, text_size), reduced_motion = COALESCE($6, reduced_motion), recaps_seen = COALESCE($7, recaps_seen)
       WHERE id = $1 RETURNING *`,
      [req.user.id, value.name, value.timeZone, value.weekStart, value.textSize, value.reducedMotion, value.recapsSeen],
    );
    res.json({ user: publicUser(rows[0]) });
  });

  routes.post('/login', perAddress, perLogin, async (req, res) => {
    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [readEmail(req.body?.email)]);
    if (!(await passwordMatches(rows[0]?.password_hash, readPassword(req.body?.password)))) {
      return res.status(401).json({ error: 'That email and password do not match.' });
    }
    await sessions.start(res, rows[0].id);
    res.json({ user: publicUser(rows[0]) });
  });

  routes.post('/logout', async (req, res) => {
    await sessions.end(req, res);
    res.status(204).end();
  });

  routes.post('/logout-all', sessions.requireUser, async (req, res) => {
    await sessions.endAll(req.user.id, res);
    res.status(204).end();
  });

  routes.post('/email/confirm', perAddress, async (req, res) => {
    const userId = await useLink(pool, 'confirm', req.body?.token);
    if (!userId) return badLink(res);
    await pool.query('UPDATE users SET email_confirmed_at = now() WHERE id = $1', [userId]);
    res.status(204).end();
  });

  routes.post('/email/resend', sessions.requireUser, async (req, res) => {
    if (!req.user.email_confirmed_at) await sendAnotherLink(req.user, 'confirm');
    res.status(204).end();
  });

  routes.post('/password/forgot', perAddress, async (req, res) => {
    // Answer first, then look. The wait is the same whether or not the account exists.
    res.status(204).end();
    try {
      const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [readEmail(req.body?.email)]);
      if (rows.length) await sendAnotherLink(rows[0], 'reset');
    } catch (error) {
      console.error(error.stack);
    }
  });

  routes.post('/password/reset', perAddress, async (req, res) => {
    const password = readPassword(req.body?.password);
    const problem = passwordProblem(password);
    if (problem) return checkFields(res, { password: problem });
    const passwordHash = await hashPassword(password);
    const done = await transaction(pool, async (db) => {
      const userId = await useLink(db, 'reset', req.body?.token);
      if (!userId) return false;
      await db.query('UPDATE users SET password_hash = $2 WHERE id = $1', [userId, passwordHash]);
      await db.query("UPDATE email_tokens SET used_at = now() WHERE user_id = $1 AND purpose = 'reset' AND used_at IS NULL", [userId]);
      await sessions.endAll(userId, res, db);
      return true;
    });
    if (!done) return badLink(res);
    res.status(204).end();
  });

  return routes;
}
