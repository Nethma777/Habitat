import { mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import pg from 'pg';
import { createPool } from '../src/db.js';
import { migrate } from '../src/migrate.js';

export const TEST_PHOTOS = join(tmpdir(), 'habitat-test-photos');

// Every run starts with an empty test database. The real one is never touched.
export default async function setup() {
  process.loadEnvFile(new URL('../.env', import.meta.url));
  const url = new URL(process.env.TEST_DATABASE_URL);
  const name = url.pathname.slice(1);
  if (!/^\w+_test$/.test(name)) throw new Error('The test database name must end in _test');
  url.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: url.href });
  await admin.connect();
  await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();
  const pool = createPool(process.env.TEST_DATABASE_URL);
  await migrate(pool);
  await pool.end();
  const clear = () => rm(TEST_PHOTOS, { recursive: true, force: true });
  await clear();
  await mkdir(TEST_PHOTOS);
  return clear;
}
