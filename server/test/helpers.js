import { randomUUID } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db.js';
import { TEST_PHOTOS } from './global-setup.js';
import { createPhotoStore } from '../src/photos/store.js';

export const APP_URL = 'http://habitat.example';
export const PASSWORD = 'correct horse battery';
export const newEmail = () => `${randomUUID()}@example.com`;
export const person = (changes) => ({ name: 'Maya', email: newEmail(), password: PASSWORD, birthDate: '2000-05-20', ...changes });

export function setup({ limits, ...options } = {}) {
  const pool = createPool(process.env.TEST_DATABASE_URL);
  const outbox = [];
  const mailer = { send: async (mail) => { outbox.push(mail); } };
  const photoStore = createPhotoStore(mkdtempSync(join(TEST_PHOTOS, 'run-')));
  const app = createApp({ pool, mailer, photoStore, appUrl: APP_URL, limits: { perAddress: 10000, perLogin: 10000, perUpload: 10000, ...limits }, ...options });
  return {
    app,
    pool,
    photoStore,
    outbox,
    browser: () => request.agent(app), // remembers cookies, as a browser does
    mailTo: (email) => outbox.filter((mail) => mail.to === email),
  };
}

export const tokenIn = (mail) => new URL(mail.text.match(/https?:\S+/)[0]).hash.split('token=')[1];
