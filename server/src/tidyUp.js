// Clears out what has passed its time: old sessions, old links, and pages 30 days in the bin.
export async function tidyUp(pool) {
  await pool.query("DELETE FROM sessions WHERE last_used_at < now() - interval '30 days'");
  await pool.query("DELETE FROM email_tokens WHERE expires_at < now() - interval '1 day'");
  await pool.query("DELETE FROM pages WHERE removed_at < now() - interval '30 days'");
}
