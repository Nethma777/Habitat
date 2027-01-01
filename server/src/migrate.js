import { readdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createPool, transaction } from './db.js';

const FOLDER = new URL('../migrations/', import.meta.url);

// Runs each migration file once, in order, and remembers which ones are done.
export async function migrate(pool) {
  await pool.query('CREATE TABLE IF NOT EXISTS migrations (name text PRIMARY KEY, run_at timestamptz NOT NULL DEFAULT now())');
  const { rows } = await pool.query('SELECT name FROM migrations');
  const done = new Set(rows.map((row) => row.name));
  const files = (await readdir(FOLDER)).filter((name) => name.endsWith('.sql') && !done.has(name)).sort();
  for (const name of files) {
    const sql = await readFile(new URL(name, FOLDER), 'utf8');
    await transaction(pool, async (db) => {
      await db.query(sql);
      await db.query('INSERT INTO migrations (name) VALUES ($1)', [name]);
    });
  }
  return files;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const pool = createPool(process.env.DATABASE_URL);
  const files = await migrate(pool);
  console.log(files.length ? `Done: ${files.join(', ')}` : 'Nothing new to do.');
  await pool.end();
}
