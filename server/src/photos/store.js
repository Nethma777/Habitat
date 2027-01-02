import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Keeps photo files in a private folder. Only the server can read it, so there is no web address to guess.
// A storage service can take its place by offering the same three actions.
export function createPhotoStore(folder) {
  mkdirSync(folder, { recursive: true });
  const at = (key) => join(folder, key);
  return {
    folder,
    async put(bytes) {
      const key = `${randomUUID()}.webp`;
      await writeFile(at(key), bytes, { flag: 'wx' });
      return key;
    },
    get: (key) => readFile(at(key)),
    remove: (key) => rm(at(key), { force: true }), // already gone is fine
  };
}

// Keeps photos in the database, for hosting that forgets its files when it restarts.
export const createDatabasePhotoStore = (pool) => ({
  async put(bytes) {
    const key = `${randomUUID()}.webp`;
    await pool.query('INSERT INTO photo_files (storage_key, bytes) VALUES ($1, $2)', [key, bytes]);
    return key;
  },
  async get(key) {
    const { rows } = await pool.query('SELECT bytes FROM photo_files WHERE storage_key = $1', [key]);
    if (!rows.length) throw new Error('A photo file is missing.');
    return rows[0].bytes;
  },
  remove: (key) => pool.query('DELETE FROM photo_files WHERE storage_key = $1', [key]),
});
