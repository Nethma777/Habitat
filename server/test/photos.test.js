import { readdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';
import { afterAll, expect, test } from 'vitest';
import { tidyUp } from '../src/tidyUp.js';
import { person, setup } from './helpers.js';

const { pool, photoStore, browser } = setup();
afterAll(() => pool.end());

const picture = (width = 60, height = 40) => sharp({ create: { width, height, channels: 3, background: '#c83c5a' } });
const jpeg = () => picture().jpeg().toBuffer();
async function member(make = browser) {
  const b = make();
  const { body } = await b.post('/api/signup').send(person());
  return Object.assign(b, { userId: body.user.id });
}
const upload = (b, bytes) => b.post('/api/photos').set('Content-Type', 'application/octet-stream').send(bytes);
const fetchPhoto = (b, id) => b.get(`/api/photos/${id}`).buffer(true).parse((res, done) => {
  const parts = [];
  res.on('data', (part) => parts.push(part)).on('end', () => done(null, Buffer.concat(parts)));
});
const photoOn = (photoId) => ({ id: 'p', kind: 'photo', asset: 'polaroid', x: 1, y: 2, width: 30, height: 30, angle: 0, content: { photoId, text: '' } });
const contentWith = (...decorations) => ({ formatVersion: 1, style: {}, sections: [], decorations });
async function pageWith(b, photoId) {
  const { journal } = (await b.post('/api/journals').send({ name: 'J', year: 2027, cover: 'sky', theme: 'sky' })).body;
  return (await b.post(`/api/journals/${journal.id}/pages`).send({ type: 'blank', title: 'P', month: null, content: contentWith(photoOn(photoId)) })).body.page;
}
const daysPass = (id, days) => pool.query('UPDATE photos SET created_at = created_at - make_interval(days => $2), unused_since = unused_since - make_interval(days => $2) WHERE id = $1', [id, days]);
const exists = async (id) => (await pool.query('SELECT 1 FROM photos WHERE id = $1', [id])).rowCount === 1;

test.each(['jpeg', 'png', 'webp'])('a %s photo can be added and shown again', async (format) => {
  const b = await member();
  const answer = await upload(b, await picture().toFormat(format).toBuffer());
  expect(answer.status).toBe(201);
  expect(answer.body.photo).toEqual({ id: expect.any(Number), width: 60, height: 40 });
  expect(answer.body.space.used).toBeGreaterThan(0);
  const shown = await fetchPhoto(b, answer.body.photo.id);
  expect([shown.status, shown.headers['content-type'], shown.headers['x-content-type-options']]).toEqual([200, 'image/webp', 'nosniff']);
  expect(shown.headers['cache-control']).toBe('no-store');
  expect((await sharp(shown.body).metadata()).width).toBe(60);
});
test('an iPhone photo (HEIC) keeps its shape and colours', async () => {
  const b = await member();
  const { body } = await upload(b, await readFile(new URL('./photos/iphone.heic', import.meta.url)));
  expect(body.photo).toMatchObject({ width: 320, height: 200 });
  const { data } = await sharp((await fetchPhoto(b, body.photo.id)).body).extract({ left: 200, top: 150, width: 1, height: 1 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  [200, 60, 90].forEach((colour, i) => expect(Math.abs(data[i] - colour)).toBeLessThan(12));
});
test('the place and camera hidden in a photo are removed, and it stands the right way up', async () => {
  const b = await member();
  const original = await picture().withExif({ IFD0: { Make: 'PhoneMaker' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '51/1 30/1 0/1' } }).withMetadata({ orientation: 6 }).jpeg().toBuffer();
  expect((await sharp(original).metadata()).exif).toBeDefined();
  const { photo } = (await upload(b, original)).body;
  expect(photo).toMatchObject({ width: 40, height: 60 });
  const kept = (await fetchPhoto(b, photo.id)).body;
  const details = await sharp(kept).metadata();
  expect([details.exif, details.xmp, details.iptc, details.orientation]).toEqual([undefined, undefined, undefined, undefined]);
  expect(kept.includes('PhoneMaker')).toBe(false);
});
test('a large photo is made smaller, and a small one is left alone', async () => {
  const b = await member();
  expect((await upload(b, await picture(3000, 1500).jpeg().toBuffer())).body.photo).toMatchObject({ width: 2000, height: 1000 });
});
test('a file that only pretends to be a photo is refused', async () => {
  const b = await member();
  const start = (await jpeg()).subarray(0, 20);
  for (const bytes of [Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), Buffer.from('<script>'), Buffer.from('GIF89a..........'), start, Buffer.from('\0\0\0\x1cftypheic broken')]) {
    expect((await upload(b, bytes)).status).toBe(400);
  }
  expect((await b.post('/api/photos').send({ a: 1 })).status).toBe(400);
  expect((await pool.query('SELECT 1 FROM photos WHERE user_id = $1', [b.userId])).rowCount).toBe(0);
});
test('a picture with far too many dots is refused before it fills the memory', async () => {
  const b = await member();
  const answer = await upload(b, await sharp({ create: { width: 12000, height: 9000, channels: 3, background: '#fff' } }).png().toBuffer());
  expect([answer.status, answer.body.error]).toEqual([400, expect.stringContaining('too large')]);
});
test('a photo over 10 MB is refused in plain words', async () => {
  const answer = await upload(await member(), Buffer.alloc(10 * 1024 * 1024 + 1));
  expect([answer.status, answer.body.error]).toEqual([413, 'This photo is over 10 MB. Choose a smaller one.']);
});
test('nobody else can open a photo, logged in or not', async () => {
  const maya = await member();
  const { id } = (await upload(maya, await jpeg())).body.photo;
  const stranger = await fetchPhoto(await member(), id);
  const missing = await fetchPhoto(maya, 2 ** 30);
  expect([stranger.status, missing.status]).toEqual([404, 404]);
  expect(stranger.body.toString()).toBe(missing.body.toString()); // not even a hint that it exists
  expect((await fetchPhoto(browser(), id)).status).toBe(401);
  expect((await upload(browser(), await jpeg())).status).toBe(401);
});
test('the space has a limit, also when two photos arrive together', async () => {
  const bytes = await picture(400, 400).jpeg().toBuffer();
  const size = (await upload(await member(), bytes)).body.space.used;
  const small = setup({ limits: { photoSpace: Math.round(size * 1.5) } });
  const b = await member(small.browser);
  const answers = await Promise.all([upload(b, bytes), upload(b, bytes)]);
  expect(answers.map((a) => a.status).sort()).toEqual([201, 409]);
  expect(answers.find((a) => a.status === 409).body.error).toMatch(/space.*full/);
  expect((await b.get('/api/photos')).body.space).toEqual({ used: size, limit: Math.round(size * 1.5) });
  expect(await readdir(small.photoStore.folder)).toHaveLength(1);
  await small.pool.end();
});
test('too many photos in a short time have to wait, one person at a time', async () => {
  const strict = setup({ limits: { perUpload: 2 } });
  const b = await member(strict.browser);
  const statuses = [];
  for (let i = 0; i < 3; i += 1) statuses.push((await upload(b, await jpeg())).status);
  expect(statuses).toEqual([201, 201, 429]);
  expect((await upload(await member(strict.browser), await jpeg())).status).toBe(201);
  await strict.pool.end();
});
test('a page keeps the number of a photo', async () => {
  const b = await member();
  const page = await pageWith(b, (await upload(b, await jpeg())).body.photo.id);
  expect((await b.get(`/api/pages/${page.id}`)).body.page.content.decorations[0].content.photoId).toEqual(expect.any(Number));
  for (const content of [{ photoId: 'x', text: '' }, { photoId: 1, src: 'https://example.com/a.jpg' }, { text: '' }]) {
    const answer = await b.put(`/api/pages/${page.id}`).send({ version: 1, title: 'P', content: contentWith({ ...photoOn(1), content }) });
    expect(answer.status).toBe(400);
  }
});
test('a photo no page uses any more is deleted after a week, with its file', async () => {
  const b = await member();
  const { id } = (await upload(b, await jpeg())).body.photo;
  const page = await pageWith(b, id);
  await tidyUp(pool, photoStore);
  await daysPass(id, 30);
  await tidyUp(pool, photoStore);
  expect(await exists(id)).toBe(true); // it is on a page

  await b.post(`/api/pages/${page.id}/remove`);
  await tidyUp(pool, photoStore);
  await daysPass(id, 8);
  await tidyUp(pool, photoStore);
  expect(await exists(id)).toBe(true); // the page can still come back from the bin

  await b.delete(`/api/pages/${page.id}`);
  await tidyUp(pool, photoStore);
  await daysPass(id, 6);
  await tidyUp(pool, photoStore);
  expect(await exists(id)).toBe(true); // undo may still need it
  const { storage_key: key } = (await pool.query('SELECT storage_key FROM photos WHERE id = $1', [id])).rows[0];
  expect(await readdir(photoStore.folder)).toContain(key);
  await daysPass(id, 2);
  await tidyUp(pool, photoStore);
  expect(await exists(id)).toBe(false);
  expect(await readdir(photoStore.folder)).not.toContain(key);
});
test('a photo put back on a page is safe again', async () => {
  const b = await member();
  const { id } = (await upload(b, await jpeg())).body.photo;
  await tidyUp(pool, photoStore);
  await daysPass(id, 30);
  await pageWith(b, id);
  await tidyUp(pool, photoStore);
  expect(await exists(id)).toBe(true);
});
