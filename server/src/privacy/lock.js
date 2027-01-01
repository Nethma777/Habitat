import { hashPassword, passwordMatches } from '../accounts/secrets.js';

const MOST_TRIES = 5;
// The screen locks after 5 quiet minutes. The extra minute lets its "still here" message arrive late.
export const OPEN_FOR = "interval '6 minutes'";

export const isPin = (value) => typeof value === 'string' && /^[0-9]{4,6}$/.test(value);

export function createLock({ pool }) {
  const open = (sessionId) => pool.query(`UPDATE sessions SET unlocked_until = now() + ${OPEN_FOR} WHERE id = $1`, [sessionId]);
  return {
    close: (sessionId) => pool.query('UPDATE sessions SET unlocked_until = NULL WHERE id = $1', [sessionId]),
    // Only keeps an open device open. It never opens a locked one.
    stayOpen: (sessionId) => pool.query(`UPDATE sessions SET unlocked_until = now() + ${OPEN_FOR} WHERE id = $1 AND unlocked_until > now()`, [sessionId]),

    // Gives the tries left after a wrong PIN, or null when it was right.
    async tryPin(user, pin) {
      // The try is counted before the PIN is checked, so many guesses at once cannot slip through.
      const { rows } = await pool.query(
        'UPDATE users SET pin_tries = pin_tries + 1 WHERE id = $1 AND pin_tries < $2 RETURNING pin_tries, pin_hash',
        [user.id, MOST_TRIES],
      );
      if (!rows.length) return 0;
      if (!isPin(pin) || !(await passwordMatches(rows[0].pin_hash, pin))) return MOST_TRIES - rows[0].pin_tries;
      await this.accept(user);
      return null;
    },
    async accept(user) {
      await pool.query('UPDATE users SET pin_tries = 0 WHERE id = $1', [user.id]);
      await open(user.sessionId);
    },

    // A new PIN locks every other device of this person.
    async setPin(user, pin) {
      await pool.query('UPDATE users SET pin_hash = $2, pin_tries = 0 WHERE id = $1', [user.id, pin && (await hashPassword(pin))]);
      await pool.query('UPDATE sessions SET unlocked_until = NULL WHERE user_id = $1', [user.id]);
      await open(user.sessionId);
    },
  };
}
