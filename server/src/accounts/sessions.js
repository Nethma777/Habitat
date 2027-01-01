import { OPEN_FOR } from '../privacy/lock.js';
import { hashSecret, newSecret } from './secrets.js';

const DAYS = 30;

export function createSessions({ pool, secureCookies }) {
  // The __Host- prefix makes browsers insist on HTTPS and on this exact site.
  const name = secureCookies ? '__Host-habitat' : 'habitat';
  const options = { httpOnly: true, sameSite: 'lax', secure: secureCookies, path: '/' };
  const readCookie = (req) =>
    req.headers.cookie?.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name}=`))?.slice(name.length + 1);
  const giveCookie = (res, secret) => res.cookie(name, secret, { ...options, maxAge: DAYS * 24 * 60 * 60 * 1000 });

  // Finds whose device is asking, and whether that device is locked. Gives null when nobody is logged in.
  async function find(req) {
    const secret = readCookie(req);
    if (!secret) return null;
    const { rows } = await pool.query(
      `SELECT users.*, sessions.id AS "sessionId", sessions.last_used_at < now() - interval '1 hour' AS is_stale,
         pin_hash IS NOT NULL AND (unlocked_until IS NULL OR unlocked_until <= now()) AS "isLocked"
       FROM sessions JOIN users ON users.id = sessions.user_id
       WHERE sessions.token_hash = $1 AND sessions.last_used_at > now() - make_interval(days => $2)`,
      [hashSecret(secret), DAYS],
    );
    if (!rows.length) return null;
    const { is_stale: isStale, ...user } = rows[0];
    return { user, isStale, secret };
  }
  // Puts the person in req.user, or stops with "please log in".
  const requireUser = async (req, res, next) => {
    const found = await find(req);
    if (!found) return res.status(401).json({ error: 'Please log in.' });
    if (found.isStale) {
      await pool.query('UPDATE sessions SET last_used_at = now() WHERE id = $1', [found.user.sessionId]);
      giveCookie(res, found.secret);
    }
    req.user = found.user;
    next();
  };
  const refuseLocked = (req, res, next) => (req.user.isLocked ? res.status(423).json({ error: 'Habitat is locked. Enter your PIN to open it.' }) : next());

  return {
    find,
    requireUser,
    requireOpen: [requireUser, refuseLocked], // for everything that is private
    async start(res, userId, db = pool) {
      const secret = newSecret();
      await db.query(`INSERT INTO sessions (user_id, token_hash, unlocked_until) VALUES ($1, $2, now() + ${OPEN_FOR})`, [userId, hashSecret(secret)]);
      giveCookie(res, secret);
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
