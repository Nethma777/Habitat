import { afterAll, expect, test } from 'vitest';
import { APP_URL, PASSWORD, person, setup } from './helpers.js';

const { pool, browser, mailTo } = setup();
afterAll(() => pool.end());
const userRow = async (email) => (await pool.query('SELECT * FROM users WHERE email = $1', [email])).rows[0];

test('signing up creates the account and logs the person in', async () => {
  const me = person();
  const b = browser();
  const made = await b.post('/api/signup').send(me);
  expect(made.status).toBe(201);
  expect(made.body.user).toEqual({
    id: expect.any(Number),
    name: 'Maya', email: me.email, emailConfirmed: false, timeZone: 'UTC', weekStart: 'monday', textSize: 'normal', reducedMotion: false, recapsSeen: expect.any(String), hasPin: false, isLocked: false,
  });
  expect((await b.get('/api/me')).body.user.email).toBe(me.email);
});

test('the time zone of the device is kept, and a wrong one is ignored', async () => {
  const made = await browser().post('/api/signup').send(person({ timeZone: 'Asia/Colombo' }));
  expect(made.body.user.timeZone).toBe('Asia/Colombo');
  const odd = await browser().post('/api/signup').send(person({ timeZone: '+05:30' }));
  expect(odd.body.user.timeZone).toBe('UTC');
});

test('the password is stored only as an Argon2id hash', async () => {
  const me = person();
  await browser().post('/api/signup').send(me);
  const row = await userRow(me.email);
  expect(row.password_hash).toMatch(/^\$argon2id\$/);
  expect(JSON.stringify(row)).not.toContain(PASSWORD);
});

test('the date of birth is checked but never stored', async () => {
  const me = person({ birthDate: '1999-11-23' });
  await browser().post('/api/signup').send(me);
  const row = await userRow(me.email);
  expect(row.age_checked_at).toBeInstanceOf(Date);
  expect(JSON.stringify(row)).not.toContain('1999');
});

test('someone who turns 13 tomorrow is refused and nothing is saved', async () => {
  const day = new Date();
  day.setUTCFullYear(day.getUTCFullYear() - 13);
  const today = day.toISOString().slice(0, 10);
  day.setUTCDate(day.getUTCDate() + 1);
  const young = person({ birthDate: day.toISOString().slice(0, 10) });
  const refused = await browser().post('/api/signup').send(young);
  expect(refused.status).toBe(403);
  expect(refused.body.error).toBe('You need to be 13 or older to use Habitat. We have not saved your details.');
  expect(await userRow(young.email)).toBeUndefined();
  expect((await browser().post('/api/signup').send(person({ birthDate: today }))).status).toBe(201);
});

test.each([
  ['name', '   '],
  ['name', 'a'.repeat(81)],
  ['email', 'not-an-email'],
  ['email', { a: 1 }],
  ['password', 'ninechars'],
  ['password', 'a'.repeat(201)],
  ['birthDate', '2001-02-30'],
  ['birthDate', ''],
])('a wrong %s (%j) is explained beside that field', async (field, value) => {
  const answer = await browser().post('/api/signup').send(person({ [field]: value }));
  expect(answer.status).toBe(400);
  expect(Object.keys(answer.body.fields)).toEqual([field]);
});

test('one email can have only one account, whatever its capitals', async () => {
  const me = person();
  await browser().post('/api/signup').send(me);
  const again = await browser().post('/api/signup').send({ ...me, email: ` ${me.email.toUpperCase()} ` });
  expect(again.status).toBe(409);
});

test('two sign-ups at the same moment still make one account', async () => {
  const me = person();
  const answers = await Promise.all([browser().post('/api/signup').send(me), browser().post('/api/signup').send(me)]);
  expect(answers.map((a) => a.status).sort()).toEqual([201, 409]);
});

test('the cookie cannot be read by scripts or sent from other sites', async () => {
  const made = await browser().post('/api/signup').send(person());
  const cookie = made.headers['set-cookie'][0];
  expect(cookie).toMatch(/HttpOnly/);
  expect(cookie).toMatch(/SameSite=Lax/);
  const secret = cookie.match(/=([^;]+)/)[1];
  const { rows } = await pool.query('SELECT 1 FROM sessions WHERE token_hash = $1', [secret]);
  expect(rows).toHaveLength(0);
});

test('requests from another website are refused', async () => {
  const me = person();
  expect((await browser().post('/api/signup').set('Origin', 'http://evil.example').send(me)).status).toBe(403);
  expect((await browser().post('/api/signup').set('Origin', APP_URL).send(me)).status).toBe(201);
});

test('a confirmation link is emailed', async () => {
  const me = person();
  await browser().post('/api/signup').send(me);
  expect(mailTo(me.email)).toHaveLength(1);
  expect(mailTo(me.email)[0].text).toContain(`${APP_URL}/#confirm?token=`);
});
