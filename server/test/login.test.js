import { afterAll, expect, test } from 'vitest';
import { newEmail, PASSWORD, person, setup } from './helpers.js';

const { pool, browser } = setup();
afterAll(() => pool.end());

async function member() {
  const me = person();
  const b = browser();
  await b.post('/api/signup').send(me);
  return { me, b };
}
const login = (b, email, password = PASSWORD) => b.post('/api/login').send({ email, password });
const isIn = async (b) => (await b.get('/api/me')).status === 200;
const ageSession = (email, age) =>
  pool.query('UPDATE sessions SET last_used_at = now() - $2::interval WHERE user_id = (SELECT id FROM users WHERE email = $1)', [email, age]);

test('logging in works on another device', async () => {
  const { me } = await member();
  const phone = browser();
  expect(await isIn(phone)).toBe(false);
  const answer = await login(phone, me.email.toUpperCase());
  expect(answer.status).toBe(200);
  expect(answer.body.user.name).toBe('Maya');
  expect(await isIn(phone)).toBe(true);
});

test('a wrong password and an unknown email get the same answer', async () => {
  const { me } = await member();
  const wrong = await login(browser(), me.email, 'not the password');
  const unknown = await login(browser(), newEmail());
  expect(wrong.status).toBe(401);
  expect(unknown.status).toBe(401);
  expect(wrong.body).toEqual(unknown.body);
});

test('missing or odd details are refused, not a crash', async () => {
  expect((await browser().post('/api/login').send({ email: { a: 1 }, password: 5 })).status).toBe(401);
  expect((await browser().post('/api/login')).status).toBe(401);
  expect((await login(browser(), newEmail(), 'a'.repeat(5000))).status).toBe(401);
});

test('logging out ends that session on the server, not only the cookie', async () => {
  const { me, b } = await member();
  const phone = browser();
  const cookie = (await login(phone, me.email)).headers['set-cookie'][0].split(';')[0];
  expect((await phone.post('/api/logout')).status).toBe(204);
  expect((await browser().get('/api/me').set('Cookie', cookie)).status).toBe(401);
  expect(await isIn(b)).toBe(true);
});

test('logging out everywhere ends every session of that person only', async () => {
  const { me, b } = await member();
  const other = await member();
  const phone = browser();
  await login(phone, me.email);
  expect((await b.post('/api/logout-all')).status).toBe(204);
  expect([await isIn(b), await isIn(phone), await isIn(other.b)]).toEqual([false, false, true]);
});

test('a session ends after 30 days without use, and use keeps it going', async () => {
  const { me, b } = await member();
  await ageSession(me.email, '29 days');
  expect(await isIn(b)).toBe(true);
  const { rows } = await pool.query(
    "SELECT last_used_at > now() - interval '1 minute' AS fresh FROM sessions WHERE user_id = (SELECT id FROM users WHERE email = $1)", [me.email]);
  expect(rows[0].fresh).toBe(true);
  await ageSession(me.email, '31 days');
  expect(await isIn(b)).toBe(false);
});

test('too many wrong tries must wait, even with the right password', async () => {
  const strict = setup({ limits: { perAddress: 100, perLogin: 3 } });
  const me = person();
  await strict.browser().post('/api/signup').send(me);
  for (let i = 0; i < 3; i += 1) expect((await login(strict.browser(), me.email, 'wrong password')).status).toBe(401);
  const blocked = await login(strict.browser(), me.email);
  expect(blocked.status).toBe(429);
  expect(blocked.body.error).toBe('Too many tries. Please wait 15 minutes and try again.');
  await strict.pool.end();
});

test('settings can be changed, and wrong values are refused', async () => {
  const { b } = await member();
  const changes = { name: 'May', timeZone: 'Asia/Colombo', weekStart: 'sunday', textSize: 'large', reducedMotion: true };
  const saved = await b.patch('/api/me').send(changes);
  expect(saved.status).toBe(200);
  expect((await b.get('/api/me')).body.user).toMatchObject(changes);
  for (const wrong of [{ name: ' ' }, { timeZone: 'Mars/Base' }, { weekStart: 'friday' }, { textSize: 'huge' }, { reducedMotion: 'yes' }]) {
    expect((await b.patch('/api/me').send(wrong)).status).toBe(400);
  }
  expect((await b.get('/api/me')).body.user).toMatchObject(changes);
  expect((await b.patch('/api/me').send({ email: newEmail() })).status).toBe(400);
  expect((await browser().patch('/api/me').send(changes)).status).toBe(401);
});
