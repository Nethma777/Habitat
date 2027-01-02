import { attachDatabasePool, waitUntil } from '@vercel/functions';
import { createDatabaseLimitStore } from './accounts/limitStore.js';
import { createApp } from './app.js';
import { createPool } from './db.js';
import { createMailer } from './mailer.js';
import { migrate } from './migrate.js';
import { createDatabasePhotoStore } from './photos/store.js';
import { tidyUp } from './tidyUp.js';

const HOUR = 60 * 60 * 1000;
const MB = 1024 * 1024;

// Runs Habitat on Vercel, which starts a server when someone visits and may pause it right after an answer.
// So nothing is kept in the server itself, and Vercel is told when work after an answer is not finished.
export function createHandler({ env, waitUntil: keepAwake, attachPool = () => {}, mailer }) {
  const jobs = new Set();
  const later = (work) => {
    const job = Promise.resolve(work).catch((error) => console.error('Work after an answer failed:', error.code ?? error.name)).finally(() => jobs.delete(job));
    jobs.add(job);
  };
  let started;
  let tidiedAt = 0;

  async function start() {
    const address = env.APP_URL || (env.VERCEL_PROJECT_PRODUCTION_URL && `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`);
    if (!env.DATABASE_URL || !address) throw Object.assign(new Error('A setting is missing.'), { code: env.DATABASE_URL ? 'NO_APP_URL' : 'NO_DATABASE_URL' });
    const pool = createPool(env.DATABASE_URL);
    pool.on('error', (error) => console.error('Lost a database connection:', error.code));
    attachPool(pool);
    try {
      await migrate(pool);
    } catch (error) {
      await pool.end();
      throw error;
    }
    const photoStore = createDatabasePhotoStore(pool);
    const app = createApp({
      pool,
      photoStore,
      mailer: mailer ?? createMailer({ brevoKey: env.BREVO_API_KEY, from: env.MAIL_FROM }),
      appUrl: address,
      secureCookies: true,
      trustProxy: 1,
      limits: { photoSpace: (Number(env.PHOTO_SPACE_MB) || 30) * MB },
      limitStore: createDatabaseLimitStore(pool),
      later,
    });
    return { app, pool, photoStore };
  }

  // Waits until the answer is sent and everything that follows it is done.
  const untilDone = (res) =>
    new Promise((resolve) => {
      res.once('close', async () => {
        await new Promise(setImmediate);
        while (jobs.size) await Promise.all(jobs);
        resolve();
      });
    });

  async function handler(req, res) {
    keepAwake(untilDone(res));
    try {
      started ??= start();
      const { app, pool, photoStore } = await started;
      if (Date.now() - tidiedAt > HOUR) {
        tidiedAt = Date.now();
        later(tidyUp(pool, photoStore));
      }
      app(req, res);
    } catch (error) {
      started = undefined; // the next visit tries again
      console.error('Habitat could not start:', error.code ?? error.name);
      res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: 'Habitat is not ready yet. Please try again in a minute.' }));
    }
  }
  handler.close = async () => (await started)?.pool.end();
  return handler;
}

export default createHandler({ env: process.env, waitUntil, attachPool: attachDatabasePool });
