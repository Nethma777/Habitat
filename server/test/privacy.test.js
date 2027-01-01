import { readdir } from 'node:fs/promises';
import sharp from 'sharp';
import { afterAll, expect, test } from 'vitest';
import yauzl from 'yauzl';
import { tidyUp } from '../src/tidyUp.js';
import { PASSWORD, person, setup } from './helpers.js';

const { pool, photoStore, browser, mailTo } = setup();
afterAll(() => pool.end());

const PIN = '2580';
async function member(make = browser) {
  const b = make();
  const details = person();
  const { body } = await b.post('/api/signup').send(details);
  return Object.assign(b, { userId: body.user.id, details, make });
}
const withPin = async (make) => {
  const b = await member(make);
  expect((await b.put('/api/me/pin').send({ pin: PIN, password: PASSWORD })).status).toBe(200);
  return b;
};
const another = async (b) => {
  const phone = b.make();
  await phone.post('/api/login').send({ email: b.details.email, password: PASSWORD });
  return phone;
};
const lock = (b) => b.post('/api/lock');
const unlock = (b, body) => b.post('/api/unlock').send(body);
const isOpen = async (b) => (await b.get('/api/journals')).status === 200;
const me = async (b) => (await b.get('/api/me')).body.user;
const jpeg = () => sharp({ create: { width: 60, height: 40, channels: 3, background: '#c83c5a' } }).jpeg().toBuffer();

test('a PIN has 4 to 6 digits and needs the password', async () => {
  const b = await member();
  for (const pin of ['123', '1234567', '12a4', 1234, '١٢٣٤', undefined]) expect((await b.put('/api/me/pin').send({ pin, password: PASSWORD })).status).toBe(400);
  const wrong = await b.put('/api/me/pin').send({ pin: PIN, password: 'not my password' });
  expect([wrong.status, Object.keys(wrong.body.fields)]).toEqual([400, ['password']]);
  expect(await me(b)).toMatchObject({ hasPin: false, isLocked: false });
  await b.put('/api/me/pin').send({ pin: PIN, password: PASSWORD });
  expect(await me(b)).toMatchObject({ hasPin: true, isLocked: false });
  expect(JSON.stringify((await pool.query('SELECT * FROM users WHERE id = $1', [b.userId])).rows[0])).not.toContain(PIN);
});
test('while locked, the server gives nothing of the journal away', async () => {
  const b = await withPin();
  const { journal } = (await b.post('/api/journals').send({ name: 'J', year: 2027, cover: 'sky', theme: 'sky' })).body;
  const { photo } = (await b.post('/api/photos').set('Content-Type', 'application/octet-stream').send(await jpeg())).body;
  await lock(b);
  expect(await me(b)).toMatchObject({ hasPin: true, isLocked: true });
  const wanted = [
    ['get', '/journals'], ['get', `/journals/${journal.id}`], ['post', '/journals'], ['get', '/pages?date=2027-01-01'], ['get', '/pages/1'], ['put', '/pages/1'],
    ['get', '/photos'], ['get', `/photos/${photo.id}`], ['post', '/photos'], ['get', '/days?from=2027-01-01&to=2027-01-02'], ['post', '/habits'], ['put', '/moods/2027-01-01'],
    ['post', '/goals'], ['get', '/export'], ['patch', '/me'], ['put', '/me/pin'], ['delete', '/me/pin'], ['delete', '/me'],
  ];
  for (const [method, path] of wanted) expect((await b[method](`/api${path}`)).status, `${method} ${path}`).toBe(423);
  expect((await unlock(b, { pin: PIN })).body.user.isLocked).toBe(false);
  expect(await isOpen(b)).toBe(true);
});
test('it locks by itself when nobody is there, and stays open while someone is', async () => {
  const b = await withPin();
  const pass = (minutes) => pool.query('UPDATE sessions SET unlocked_until = unlocked_until - make_interval(mins => $2) WHERE user_id = $1', [b.userId, minutes]);
  await pass(4);
  await b.get('/api/journals'); // loading something is not the same as being there
  await pass(1);
  expect(await isOpen(b)).toBe(true);
  expect((await b.post('/api/active')).status).toBe(204);
  await pass(5);
  expect(await isOpen(b)).toBe(true);
  await pass(1);
  expect(await isOpen(b)).toBe(false);
  await b.post('/api/active'); // being there does not open it again
  expect(await isOpen(b)).toBe(false);
});
test('after five wrong tries only the password opens it', async () => {
  const b = await withPin();
  await lock(b);
  const answers = [];
  for (let i = 0; i < 6; i += 1) answers.push((await unlock(b, { pin: '0000' })).body.triesLeft);
  expect(answers).toEqual([4, 3, 2, 1, 0, 0]);
  const right = await unlock(b, { pin: PIN });
  expect([right.status, right.body.error]).toEqual([403, expect.stringContaining('password')]);
  expect((await unlock(b, { password: 'wrong wrong' })).status).toBe(403);
  expect((await unlock(b, { password: PASSWORD })).status).toBe(200);
  await lock(b);
  expect((await unlock(b, { pin: PIN })).status).toBe(200);
});
test('guessing many PINs at the same moment gives no extra tries', async () => {
  const b = await withPin();
  await lock(b);
  await Promise.all(['0000', '1111', '2222', '3333', '4444', '5555', '6666'].map((pin) => unlock(b, { pin })));
  expect((await unlock(b, { pin: PIN })).status).toBe(403);
});
test('wrong passwords at the lock have to wait too', async () => {
  const strict = setup({ limits: { perLogin: 2 } });
  const b = await withPin(strict.browser);
  await lock(b);
  const statuses = [];
  for (const password of ['nope nope 1', 'nope nope 2', PASSWORD]) statuses.push((await unlock(b, { password })).status);
  expect(statuses).toEqual([403, 403, 429]);
  await strict.pool.end();
});
test('each device has its own lock, and a new PIN locks the others', async () => {
  const b = await withPin();
  const phone = await another(b);
  expect(await isOpen(phone)).toBe(true); // the password was just typed there
  await lock(b);
  expect(await isOpen(phone)).toBe(true);
  await b.post('/api/unlock').send({ pin: PIN });
  await b.put('/api/me/pin').send({ pin: '999999', password: PASSWORD });
  expect([await isOpen(b), await isOpen(phone)]).toEqual([true, false]);
});
test('the PIN can be removed with the password', async () => {
  const b = await withPin();
  expect((await b.delete('/api/me/pin').send({ password: 'wrong wrong' })).status).toBe(400);
  expect((await b.delete('/api/me/pin').send({ password: PASSWORD })).body.user).toMatchObject({ hasPin: false, isLocked: false });
  await lock(b);
  expect(await isOpen(b)).toBe(true); // without a PIN nothing can lock
});

// Opens a ZIP and gives its files by name.
const unzip = (bytes) => new Promise((resolve, reject) => {
  yauzl.fromBuffer(bytes, { lazyEntries: true }, (error, zip) => {
    if (error) return reject(error);
    const files = {};
    zip.on('entry', (entry) => zip.openReadStream(entry, (problem, stream) => {
      if (problem) return reject(problem);
      const parts = [];
      stream.on('data', (part) => parts.push(part)).on('end', () => { files[entry.fileName] = Buffer.concat(parts); zip.readEntry(); });
    })).on('end', () => resolve(files)).on('error', reject);
    zip.readEntry();
  });
});
const download = async (b) => {
  const answer = await b.get('/api/export').buffer(true).parse((res, done) => {
    const parts = [];
    res.on('data', (part) => parts.push(part)).on('end', () => done(null, Buffer.concat(parts)));
  });
  return { answer, files: answer.status === 200 ? await unzip(answer.body) : {} };
};
async function fill(b) {
  const { journal } = (await b.post('/api/journals').send({ name: 'My <b>2027</b>', year: 2027, cover: 'sky', theme: 'sky' })).body;
  const { photo } = (await b.post('/api/photos').set('Content-Type', 'application/octet-stream').send(await jpeg())).body;
  const content = {
    formatVersion: 1, style: {},
    sections: [
      { id: 'w', type: 'writing', title: 'My day', width: 'full', content: { prompt: 'Why "so"?', doc: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'සුභ <script>alert(1)</script>', marks: [{ type: 'bold' }] }] }, { type: 'bulletList', content: [{ type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'mango' }] }] }] }] } } },
      { id: 'o', type: 'writing', title: 'Old', width: 'half', content: { text: 'one\ntwo & three' } },
      { id: 'g', type: 'goals', title: 'Goals', width: 'half', content: { items: [{ id: 'a', text: 'Swim', done: true }] } },
    ],
    decorations: [
      { id: 'p', kind: 'photo', asset: 'polaroid', x: 1, y: 1, width: 9, height: 9, angle: 0, content: { photoId: photo.id, text: 'at "the" sea' } },
      { id: 'n', kind: 'note', asset: 'note', x: 1, y: 1, width: 9, height: 9, angle: 0, content: { text: 'call Amma' } },
    ],
  };
  const { page } = (await b.post(`/api/journals/${journal.id}/pages`).send({ type: 'diary', title: 'Dear diary', month: 1, date: '2027-01-01', content })).body;
  const { habit } = (await b.post('/api/habits').send({ name: 'Read', color: 'blue', type: 'check', unit: null, direction: null, target: null, suggestions: true })).body;
  await b.put(`/api/habits/${habit.id}/entries/2026-01-05`).send({ value: 1, note: 'chapter six' });
  await b.put('/api/moods/2026-01-05').send({ mood: 'good', note: 'rain' });
  return { journal, photo, page, habit };
}

test('the download has all writing, numbers and photos, and can be read without Habitat', async () => {
  const b = await member();
  const { page, photo, journal } = await fill(b);
  const { answer, files } = await download(b);
  expect(answer.headers['content-type']).toBe('application/zip');
  expect(answer.headers['content-disposition']).toMatch(/^attachment; filename="?habitat-\d{4}-\d\d-\d\d\.zip"?$/);
  expect(Object.keys(files).sort()).toEqual(['data.json', 'index.html', `pages/${page.id}.html`, `photos/${photo.id}.webp`, 'tracking.html'].sort());
  const html = files[`pages/${page.id}.html`].toString();
  for (const words of ['<strong>සුභ &lt;script&gt;alert(1)&lt;/script&gt;</strong>', '<li><p>mango</p></li>', 'Why &quot;so&quot;?', 'two &amp; three', 'Swim', 'call Amma', `src="../photos/${photo.id}.webp"`, 'at &quot;the&quot; sea', '1 January 2027']) expect(html).toContain(words);
  expect(html).not.toContain('<script');
  expect(files['index.html'].toString()).toContain('My &lt;b&gt;2027&lt;/b&gt;');
  expect(files['index.html'].toString()).toContain(`href="pages/${page.id}.html"`);
  for (const words of ['Read', 'chapter six', 'rain']) expect(files['tracking.html'].toString()).toContain(words);
  expect((await sharp(files[`photos/${photo.id}.webp`]).metadata()).width).toBe(60);
  const data = JSON.parse(files['data.json']);
  expect(data).toMatchObject({ account: { name: 'Maya', email: b.details.email }, journals: [{ id: journal.id }], pages: [{ id: page.id, title: 'Dear diary' }], habits: [{ name: 'Read' }], entries: [{ note: 'chapter six' }], moods: [{ mood: 'good' }], goals: [] });
  expect(files['data.json'].toString()).not.toMatch(/argon2|hash|storage_key/);
});
test('a download needs a login, holds only your own things, and works when empty', async () => {
  const maya = await member();
  const { page } = await fill(maya);
  expect((await browser().get('/api/export')).status).toBe(401);
  const { files } = await download(await member());
  expect(Object.keys(files).sort()).toEqual(['data.json', 'index.html', 'tracking.html']);
  expect(JSON.parse(files['data.json']).pages).toEqual([]);
  expect(files['index.html'].toString()).not.toContain(`${page.id}.html`);
});
test('deleting the account needs the password', async () => {
  const b = await member();
  expect((await b.delete('/api/me').send({ password: 'wrong wrong' })).status).toBe(400);
  expect((await b.delete('/api/me').send({})).status).toBe(400);
  expect((await me(b)).id).toBe(b.userId);
});
test('a deleted account is gone at once: on every device, every record and every photo', async () => {
  const b = await member();
  const phone = await another(b);
  await fill(b);
  const other = await member();
  await fill(other);
  const { storage_key: key } = (await pool.query('SELECT storage_key FROM photos WHERE user_id = $1', [b.userId])).rows[0];
  expect((await b.delete('/api/me').send({ password: PASSWORD })).status).toBe(204);
  expect([(await b.get('/api/me')).status, (await phone.get('/api/journals')).status]).toEqual([401, 401]);
  expect((await browser().post('/api/login').send({ email: b.details.email, password: PASSWORD })).status).toBe(401);
  // Every table that names a person is checked, so a table added later cannot be forgotten.
  const { rows: tables } = await pool.query("SELECT table_name FROM information_schema.columns WHERE table_schema = 'public' AND column_name = 'user_id'");
  expect(tables.length).toBeGreaterThan(5);
  for (const { table_name: table } of tables) expect((await pool.query(`SELECT 1 FROM ${table} WHERE user_id = $1`, [b.userId])).rowCount, table).toBe(0);
  expect(await readdir(photoStore.folder)).not.toContain(key);
  expect((await pool.query('SELECT 1 FROM files_to_delete')).rowCount).toBe(0);
  expect(mailTo(b.details.email).at(-1).subject).toBe('Your Habitat account is deleted');
  expect(await isOpen(other)).toBe(true);
  expect((await pool.query('SELECT 1 FROM photos WHERE user_id = $1', [other.userId])).rowCount).toBe(1);
  expect((await browser().post('/api/signup').send(person({ email: b.details.email }))).status).toBe(201);
});
test('a photo file that could not be deleted at once is deleted later', async () => {
  const key = await photoStore.put(Buffer.from('x'));
  await pool.query('INSERT INTO files_to_delete (storage_key) VALUES ($1)', [key]);
  await tidyUp(pool, photoStore);
  expect(await readdir(photoStore.folder)).not.toContain(key);
  expect((await pool.query('SELECT 1 FROM files_to_delete WHERE storage_key = $1', [key])).rowCount).toBe(0);
});
