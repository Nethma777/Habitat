import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { afterAll, beforeAll, expect, test } from 'vitest';
import request from 'supertest';
import { createDatabaseLimitStore } from '../src/accounts/limitStore.js';
import { createPool } from '../src/db.js';
import { migrate } from '../src/migrate.js';
import { SAFE } from '../src/screens.js';
import { tidyUp } from '../src/tidyUp.js';
import { createHandler } from '../src/vercel.js';
import { newEmail, person, setup } from './helpers.js';

const pool = createPool(process.env.TEST_DATABASE_URL);
afterAll(() => pool.end());
beforeAll(() => pool.query('DELETE FROM request_limits'));

const env = { DATABASE_URL: process.env.TEST_DATABASE_URL, VERCEL_PROJECT_PRODUCTION_URL: 'habitat.example' };
const APP = 'https://habitat.example';

// Plays the part of Vercel: gives each request to the handler and remembers the work it must wait for.
function vercel(options) {
  const waiting = [];
  const handler = createHandler({ waitUntil: (work) => waiting.push(work), ...options });
  return { server: createServer(handler), waiting, close: () => handler.close() };
}

test('two servers share one count of wrong passwords', async () => {
  const limitStore = createDatabaseLimitStore(pool);
  const options = { limits: { perLogin: 2 }, limitStore };
  const [one, two] = [setup(options), setup(options)];
  const email = newEmail();
  const login = (app) => request(app).post('/api/login').send({ email, password: 'wrong wrong wrong' });
  expect((await login(one.app)).status).toBe(401);
  expect((await login(two.app)).status).toBe(401);
  expect((await login(one.app)).status).toBe(429);
  const { rows } = await pool.query('SELECT key FROM request_limits');
  expect(rows.length).toBeGreaterThan(0);
  expect(JSON.stringify(rows)).not.toContain(email); // the list never says who tried
  await Promise.all([one.pool.end(), two.pool.end()]);
});

test('a count starts again after its time, and old counts are cleared', async () => {
  const store = createDatabaseLimitStore(pool)('test');
  store.init({ windowMs: 60_000 });
  expect((await store.increment('a')).totalHits).toBe(1);
  const second = await store.increment('a');
  expect(second.totalHits).toBe(2);
  expect(second.resetTime.getTime()).toBeGreaterThan(Date.now());
  await store.decrement('a');
  expect((await store.increment('a')).totalHits).toBe(2);
  await pool.query("UPDATE request_limits SET ends_at = now() - interval '1 second'");
  expect((await store.increment('a')).totalHits).toBe(1);
  await store.resetKey('a');
  expect((await store.increment('a')).totalHits).toBe(1);
  await pool.query("UPDATE request_limits SET ends_at = now() - interval '1 second'");
  await tidyUp(pool, { remove: async () => {} });
  expect((await pool.query('SELECT 1 FROM request_limits')).rows).toEqual([]);
});

test('many servers can start at the same moment', async () => {
  await pool.query('CREATE SCHEMA fresh');
  const url = new URL(process.env.TEST_DATABASE_URL);
  url.searchParams.set('options', '-c search_path=fresh');
  const pools = Array.from({ length: 4 }, () => createPool(url.href));
  try {
    const done = await Promise.all(pools.map((each) => migrate(each)));
    expect(done.filter((files) => files.length)).toHaveLength(1);
  } finally {
    await Promise.all(pools.map((each) => each.end()));
    await pool.query('DROP SCHEMA fresh CASCADE');
  }
});

test('on Vercel, signing up works with a safe cookie, and only from our own address', async () => {
  const { server, waiting, close } = vercel({ env });
  const signup = (from) => request(server).post('/api/signup').set('Origin', from).send(person());
  const made = await signup(APP);
  expect(made.status).toBe(201);
  expect(made.headers['set-cookie'][0]).toMatch(/^__Host-habitat=.*Secure/);
  expect((await signup('https://other.example')).status).toBe(403);
  await Promise.all(waiting); // every piece of work after an answer comes to an end
  await close();
});

test('Vercel waits for the work that comes after an answer', async () => {
  let finish;
  const mailer = { send: () => new Promise((resolve) => { finish = resolve; }) };
  const { server, waiting, close } = vercel({ env, mailer });
  await request(server).post('/api/signup').set('Origin', APP).send(person());
  let isOver = false;
  const all = Promise.all(waiting).then(() => { isOver = true; });
  await new Promise((resolve) => setTimeout(resolve, 300));
  expect(isOver).toBe(false); // the email is still on its way
  finish();
  await all;
  await close();
});

test('a wrong database address gives a calm answer, and nothing private', async () => {
  const { server, close } = vercel({ env: { ...env, DATABASE_URL: 'postgres://me:secret@127.0.0.1:1/none' } });
  const answer = await request(server).get('/api/me');
  expect([answer.status, answer.body]).toEqual([503, { error: 'Habitat is not ready yet. Please try again in a minute.' }]);
  await close();
  const empty = vercel({ env: {} });
  expect((await request(empty.server).get('/api/me')).status).toBe(503);
});

test('Vercel gives the screens the same safe headers as our own server', () => {
  const { headers } = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'));
  const given = Object.fromEntries(headers.flatMap((rule) => rule.headers).map(({ key, value }) => [key, value]));
  expect(given).toMatchObject(SAFE);
});
