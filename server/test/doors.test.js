import { readFile, readdir } from 'node:fs/promises';
import { afterAll, expect, test } from 'vitest';
import { PASSWORD, person, setup } from './helpers.js';

const { pool, browser } = setup();
afterAll(() => pool.end());

// Reads every address from the code itself, so a new one is checked without anybody remembering to add it.
async function allRoutes() {
  const found = [];
  for (const name of await readdir(new URL('../src', import.meta.url), { recursive: true })) {
    if (!name.endsWith('routes.js')) continue;
    const code = await readFile(new URL(`../src/${name.replaceAll('\\', '/')}`, import.meta.url), 'utf8');
    for (const [, method, path] of code.matchAll(/routes\.(get|post|put|patch|delete)\('([^']+)'/g)) found.push([method, path]);
  }
  return found;
}
const knock = (b, [method, path]) => b[method](`/api${path.replace(':id', '1').replace(':day', '2026-01-01')}`).send({});

// For people who are not logged in yet.
const OPEN_TO_ALL = ['post /signup', 'post /login', 'post /logout', 'post /email/confirm', 'post /password/forgot', 'post /password/reset'];
// What a locked device may still do.
const OPEN_WHEN_LOCKED = [...OPEN_TO_ALL, 'get /me', 'post /lock', 'post /unlock', 'post /active', 'post /logout-all', 'post /email/resend'];

test('every door is closed to someone who is not logged in', async () => {
  const routes = await allRoutes();
  expect(routes.length).toBeGreaterThan(35);
  for (const route of routes) {
    if (!OPEN_TO_ALL.includes(route.join(' '))) expect((await knock(browser(), route)).status, route.join(' ')).toBe(401);
  }
});
test('every private door is closed while a device is locked', async () => {
  const b = browser();
  await b.post('/api/signup').send(person());
  await b.put('/api/me/pin').send({ pin: '2580', password: PASSWORD });
  await b.post('/api/lock');
  for (const route of await allRoutes()) {
    if (!OPEN_WHEN_LOCKED.includes(route.join(' '))) expect((await knock(b, route)).status, route.join(' ')).toBe(423);
  }
});
