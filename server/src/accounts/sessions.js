import { hashSecret, newSecret } from './secrets.js';

const DAYS = 30;

export function createSessions({ pool, secureCookies }) {
  // The __Host- prefix makes browsers insist on HTTPS and on this exact site.
  const name = secureCookies ? '__Host-habitat' : 'habitat';
  const options = { httpOnly: true, sameSite: 'lax', secure: secureCookies, path: '/' };
  const readCookie = (req) =>
    req.headers.cookie?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1);
  const giveCookie = (res, secret) => res.cookie(name, secret, { ...options, maxAge: DAYS * 24 * 60 * 60 * 1000 });

  return {
    async start(res, userId, db = pool) {
      const secret = newSecret();
      await db.query('INSERT INTO sessions (user_id, token_hash) VALUES ($1, $2)', [userId, hashSecret(secret)]);
      giveCookie(res, secret);
    },

    // Finds who is asking. Puts the person in req.user, or stops with "please log in".
    requireUser: async (req, res, next) => {
      const secret = readCookie(req);
      const { rows } = secret
        ? await pool.query(
            `SELECT users.*, sessions.id AS session_id, sessions.last_used_at < now() - interval '1 hour' AS is_stale
             FROM sessions JOIN users ON users.id = sessions.user_id
             WHERE sessions.token_hash = $1 AND sessions.last_used_at > now() - make_interval(days => $2)`,
            [hashSecret(secret), DAYS],
          )
        : { rows: [] };
      if (!rows.length) return res.status(401).json({ error: 'Please log in.' });
      const { session_id: sessionId, is_stale: isStale, ...user } = rows[0];
      if (isStale) {
        await pool.query('UPDATE sessions SET last_used_at = now() WHERE id = $1', [sessionId]);
        giveCookie(res, secret);
      }
      req.user = user;
      next();
    },

    async end(req, res) {
      const secret = readCookie(req);
      if (secret) await pool.query('DELETE FROM sessions WHERE token_hash = $1', [hashSecret(secret)]);
      res.clearCookie(name, options);
    },

    async endAll(userId, res, db = pool) {
      await db.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
      res.clearCookie(name, options);
    },
  };
}
