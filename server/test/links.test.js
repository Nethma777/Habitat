import { afterAll, expect, test, vi } from 'vitest';
import { newEmail, PASSWORD, person, setup, tokenIn } from './helpers.js';

const { pool, browser, mailTo } = setup();
afterAll(() => pool.end());
const NEW = 'a brand new password';

async function member() {
  const me = person();
  const b = browser();
  await b.post('/api/signup').send(me);
  return { me, b };
}
async function resetToken(email) {
  const before = mailTo(email).length;
  await browser().post('/api/password/forgot').send({ email });
  await vi.waitFor(() => expect(mailTo(email).length).toBe(before + 1));
  return tokenIn(mailTo(email).at(-1));
}
const reset = (token, password = NEW) => browser().post('/api/password/reset').send({ token, password });
const login = async (email, password) => (await browser().post('/api/login').send({ email, password })).status;
const expire = (email) => pool.query("UPDATE email_tokens SET expires_at = now() - interval '1 second' WHERE user_id = (SELECT id FROM users WHERE email = $1)", [email]);
const hoursLeft = async (email, purpose) => (await pool.query(
  'SELECT round(extract(epoch FROM expires_at - now()) / 3600)::int AS h FROM email_tokens WHERE purpose = $2 AND user_id = (SELECT id FROM users WHERE email = $1)', [email, purpose])).rows[0].h;

test('the emailed link confirms the address, once', async () => {
  const { me, b } = await member();
  expect(await hoursLeft(me.email, 'confirm')).toBe(24);
  const token = tokenIn(mailTo(me.email)[0]);
  expect((await browser().post('/api/email/confirm').send({ token })).status).toBe(204);
  expect((await b.get('/api/me')).body.user.emailConfirmed).toBe(true);
  expect((await browser().post('/api/email/confirm').send({ token })).status).toBe(400);
});

test('an expired or made-up confirmation link does nothing', async () => {
  const { me, b } = await member();
  await expire(me.email);
  for (const token of [tokenIn(mailTo(me.email)[0]), 'made-up', undefined, { a: 1 }]) {
    expect((await browser().post('/api/email/confirm').send({ token })).status).toBe(400);
  }
  expect((await b.get('/api/me')).body.user.emailConfirmed).toBe(false);
});

test('a new confirmation link can be sent, but not endlessly', async () => {
  const { me, b } = await member();
  for (let i = 0; i < 6; i += 1) expect((await b.post('/api/email/resend')).status).toBe(204);
  expect(mailTo(me.email)).toHaveLength(3);
});

test('forgot password answers the same whether or not the account exists', async () => {
  const { me } = await member();
  const known = await browser().post('/api/password/forgot').send({ email: me.email });
  const nobody = newEmail();
  const unknown = await browser().post('/api/password/forgot').send({ email: nobody });
  expect([known.status, known.text]).toEqual([unknown.status, unknown.text]);
  await vi.waitFor(() => expect(mailTo(me.email)).toHaveLength(2));
  expect(mailTo(nobody)).toHaveLength(0);
});

test('a reset link changes the password once and logs everyone out', async () => {
  const { me, b } = await member();
  const token = await resetToken(me.email);
  expect(await hoursLeft(me.email, 'reset')).toBe(1);
  expect((await reset(token)).status).toBe(204);
  expect((await b.get('/api/me')).status).toBe(401);
  expect(await login(me.email, PASSWORD)).toBe(401);
  expect(await login(me.email, NEW)).toBe(200);
  expect((await reset(token, 'yet another password')).status).toBe(400);
  expect(await login(me.email, NEW)).toBe(200);
});

test('using one reset link cancels the older ones', async () => {
  const { me } = await member();
  const older = await resetToken(me.email);
  const newer = await resetToken(me.email);
  expect((await reset(newer)).status).toBe(204);
  expect((await reset(older, 'sneaky password')).status).toBe(400);
});

test('the same link used twice at once works only once', async () => {
  const { me } = await member();
  const token = await resetToken(me.email);
  const answers = await Promise.all([reset(token), reset(token, 'the other password')]);
  expect(answers.map((a) => a.status).sort()).toEqual([204, 400]);
});

test('a password that is too short does not use up the link', async () => {
  const { me } = await member();
  const token = await resetToken(me.email);
  const short = await reset(token, 'short');
  expect(short.status).toBe(400);
  expect(short.body.fields.password).toBe('Use at least 10 characters.');
  expect((await reset(token)).status).toBe(204);
});

test('an expired reset link and a confirmation link cannot change a password', async () => {
  const { me } = await member();
  expect((await reset(tokenIn(mailTo(me.email)[0]))).status).toBe(400);
  const token = await resetToken(me.email);
  await expire(me.email);
  expect((await reset(token)).status).toBe(400);
  expect(await login(me.email, PASSWORD)).toBe(200);
});
