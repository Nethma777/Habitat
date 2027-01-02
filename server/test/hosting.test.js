import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, afterEach, expect, test, vi } from 'vitest';
import { createMailer } from '../src/mailer.js';
import { createDatabasePhotoStore } from '../src/photos/store.js';
import { tidyUp } from '../src/tidyUp.js';
import { person, setup } from './helpers.js';

const clientFolder = mkdtempSync(join(tmpdir(), 'habitat-client-'));
mkdirSync(join(clientFolder, 'assets'));
writeFileSync(join(clientFolder, 'index.html'), '<title>Habitat</title>');
writeFileSync(join(clientFolder, 'assets/index-abc.js'), 'let a');

const { app, pool } = setup({ clientFolder, trustProxy: 1 });
afterAll(() => pool.end());
afterEach(() => vi.unstubAllGlobals());

test('the server hands out the screens with safe headers', async () => {
  const page = await request(app).get('/');
  expect([page.status, page.text]).toEqual([200, '<title>Habitat</title>']);
  expect(page.headers['cache-control']).toBe('no-cache'); // a new version shows at once
  expect(page.headers['content-security-policy']).toMatch(/script-src 'self';.*frame-ancestors 'none'/);
  expect([page.headers['x-content-type-options'], page.headers['referrer-policy']]).toEqual(['nosniff', 'same-origin']);
  const script = await request(app).get('/assets/index-abc.js');
  expect(script.headers['cache-control']).toBe('public, max-age=31536000, immutable');
  expect((await request(app).get('/nothing-here')).status).toBe(404);
  expect((await request(app).get('/api/nothing')).body).toEqual({ error: 'Not found.' });
});

test('photos can live in the database and leave with their account', async () => {
  const photoStore = createDatabasePhotoStore(pool);
  const b = setup({ photoStore }).browser();
  const me = person();
  await b.post('/api/signup').send(me);
  const bytes = await sharp({ create: { width: 30, height: 20, channels: 3, background: '#c83c5a' } }).png().toBuffer();
  const { photo } = (await b.post('/api/photos').set('Content-Type', 'application/octet-stream').send(bytes)).body;
  const shown = await b.get(`/api/photos/${photo.id}`).buffer(true);
  expect([shown.status, shown.headers['content-type']]).toEqual([200, 'image/webp']);
  const kept = async () => (await pool.query('SELECT count(*)::int AS n FROM photo_files')).rows[0].n;
  expect(await kept()).toBe(1);
  expect((await b.delete('/api/me').send({ password: me.password })).status).toBe(204);
  await tidyUp(pool, photoStore);
  expect(await kept()).toBe(0);
});
test('a photo that is not in the database is an error, not an empty picture', async () => {
  await expect(createDatabasePhotoStore(pool).get('gone.webp')).rejects.toThrow('missing');
});

test('emails can go through Brevo', async () => {
  const fetch = vi.fn(async () => new Response('{}', { status: 201 }));
  vi.stubGlobal('fetch', fetch);
  await createMailer({ brevoKey: 'k', from: 'Habitat <hello@habitat.test>' }).send({ to: 'a@example.com', subject: 'Hi', text: 'Hello' });
  const [url, { headers, body }] = fetch.mock.calls[0];
  expect([url, headers['api-key']]).toEqual(['https://api.brevo.com/v3/smtp/email', 'k']);
  expect(JSON.parse(body)).toEqual({ sender: { name: 'Habitat', email: 'hello@habitat.test' }, to: [{ email: 'a@example.com' }], subject: 'Hi', textContent: 'Hello' });
});
test('a refused email is an error that holds nothing private', async () => {
  vi.stubGlobal('fetch', async () => new Response('{"message":"a@example.com is blocked"}', { status: 400 }));
  await expect(createMailer({ brevoKey: 'k', from: 'hello@habitat.test' }).send({ to: 'a@example.com', subject: 'Hi', text: 'x' })).rejects.toMatchObject({ code: 'BREVO_400', message: 'The email service refused the message.' });
});

test('behind a hosting company, each visitor has their own limit', async () => {
  const { app: strict } = setup({ limits: { perAddress: 2 }, trustProxy: 1 });
  const login = (ip) => request(strict).post('/api/login').set('X-Forwarded-For', ip).send({ email: 'x@example.com', password: 'wrong wrong wrong' });
  for (let i = 0; i < 2; i += 1) expect((await login('203.0.113.1')).status).toBe(401);
  expect((await login('203.0.113.1')).status).toBe(429);
  expect((await login('203.0.113.2')).status).toBe(401);
});
test('without an email service Habitat still works, and only the emails fail', async () => {
  await expect(createMailer({}).send({ to: 'a@example.com', subject: 'Hi', text: 'x' })).rejects.toMatchObject({ code: 'NO_EMAIL_SERVICE' });
});
