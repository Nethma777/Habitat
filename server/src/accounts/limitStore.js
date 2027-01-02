import { hashSecret } from './secrets.js';

// Keeps the counts of tries in the database, so several servers share one count and none is lost when a server stops.
// Each limit has its own name, so their counts never mix.
export const createDatabaseLimitStore = (pool) => (name) => {
  const keyFor = (key) => hashSecret(`${name} ${key}`);
  let seconds;
  return {
    init({ windowMs }) { seconds = windowMs / 1000; },
    async increment(key) {
      const { rows } = await pool.query(
        `INSERT INTO request_limits AS old (key, hits, ends_at) VALUES ($1, 1, now() + make_interval(secs => $2))
         ON CONFLICT (key) DO UPDATE SET
           hits = CASE WHEN old.ends_at <= now() THEN 1 ELSE old.hits + 1 END,
           ends_at = CASE WHEN old.ends_at <= now() THEN excluded.ends_at ELSE old.ends_at END
         RETURNING hits, ends_at`,
        [keyFor(key), seconds],
      );
      return { totalHits: rows[0].hits, resetTime: rows[0].ends_at };
    },
    async decrement(key) {
      await pool.query('UPDATE request_limits SET hits = hits - 1 WHERE key = $1 AND hits > 0', [keyFor(key)]);
    },
    async resetKey(key) {
      await pool.query('DELETE FROM request_limits WHERE key = $1', [keyFor(key)]);
    },
  };
};
