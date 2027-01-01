import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { createPool } from '../src/db.js';

export const APP_URL = 'http://habitat.example';
export const PASSWORD = 'correct horse battery';
export const newEmail = () => `${randomUUID()}@example.com`;
export const person = (changes) => ({ name: 'Maya', email: newEmail(), password: PASSWORD, birthDate: '2000-05-20', ...changes });

export function setup(options) {
  const pool = createPool(process.env.TEST_DATABASE_URL);
  const outbox = [];
  const mailer = { send: async (mail) => { outbox.push(mail); } };
  const app = createApp({ pool, mailer, appUrl: APP_URL, limits: { perAddress: 10000, perLogin: 10000 }, ...options });
  return {
    pool,
    outbox,
    browser: () => request.agent(app), // remembers cookies, as a browser does
    mailTo: (email) => outbox.filter((mail) => mail.to === email),
  };
}

export const tokenIn = (mail) => new URL(mail.text.match(/https?:\S+/)[0]).hash.split('token=')[1];
