// A photo counts as used while any page of its owner shows it, also a page in the bin.
const USED = `EXISTS (
  SELECT 1 FROM pages JOIN journals ON journals.id = pages.journal_id, jsonb_array_elements(pages.content -> 'decorations') AS item
  WHERE journals.user_id = photos.user_id AND item -> 'content' ->> 'photoId' = photos.id::text)`;

// Deletes the photo files of accounts that no longer exist.
export async function deleteFiles(pool, photoStore) {
  const { rows } = await pool.query('SELECT storage_key FROM files_to_delete');
  for (const { storage_key: key } of rows) {
    await photoStore.remove(key);
    await pool.query('DELETE FROM files_to_delete WHERE storage_key = $1', [key]);
  }
}

// Clears out what has passed its time: old sessions, old links, pages 30 days in the bin,
// and photos that no page has used for a week. The week is for undo, and for work a phone has not sent yet.
export async function tidyUp(pool, photoStore) {
  await pool.query("DELETE FROM sessions WHERE last_used_at < now() - interval '30 days'");
  await pool.query("DELETE FROM email_tokens WHERE expires_at < now() - interval '1 day'");
  await pool.query('DELETE FROM request_limits WHERE ends_at < now()');
  await pool.query("DELETE FROM pages WHERE removed_at < now() - interval '30 days'");

  await pool.query(`UPDATE photos SET unused_since = NULL WHERE unused_since IS NOT NULL AND ${USED}`);
  await pool.query(`UPDATE photos SET unused_since = now() WHERE unused_since IS NULL AND NOT ${USED}`);
  const { rows } = await pool.query("SELECT id, storage_key FROM photos WHERE unused_since < now() - interval '7 days'");
  for (const { id, storage_key: key } of rows) {
    await photoStore.remove(key); // the file first, so a stop halfway never leaves a forgotten photo behind
    await pool.query('DELETE FROM photos WHERE id = $1', [id]);
  }
  await deleteFiles(pool, photoStore);
}
