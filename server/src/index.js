import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { createPool } from './db.js';
import { createMailer } from './mailer.js';
import { migrate } from './migrate.js';
import { createDatabasePhotoStore, createPhotoStore } from './photos/store.js';
import { tidyUp } from './tidyUp.js';

const {
  DATABASE_URL, SMTP_URL, BREVO_API_KEY, MAIL_FROM, PHOTO_FOLDER, PHOTOS_IN, PHOTO_SPACE_MB, CLIENT_FOLDER, TRUST_PROXY,
  APP_URL = process.env.RENDER_EXTERNAL_URL, // Render fills this in with the address it gave us
  HOST = '127.0.0.1', PORT = 3001,
} = process.env;
const pool = createPool(DATABASE_URL);
pool.on('error', (error) => console.error('Lost a database connection:', error.code));
await migrate(pool);
const photoStore =
  PHOTOS_IN === 'database' ? createDatabasePhotoStore(pool) : createPhotoStore(PHOTO_FOLDER || fileURLToPath(new URL('../photos', import.meta.url)));

// Once an hour, and at the start.
const clean = () => tidyUp(pool, photoStore).catch((error) => console.error('Could not clear old things:', error.code));
await clean();
setInterval(clean, 60 * 60 * 1000).unref();

const app = createApp({
  pool,
  photoStore,
  mailer: createMailer({ smtpUrl: SMTP_URL, brevoKey: BREVO_API_KEY, from: MAIL_FROM }),
  appUrl: APP_URL,
  secureCookies: APP_URL.startsWith('https:'),
  clientFolder: CLIENT_FOLDER && resolve(CLIENT_FOLDER),
  trustProxy: Number(TRUST_PROXY) || false,
  limits: PHOTO_SPACE_MB ? { photoSpace: Number(PHOTO_SPACE_MB) * 1024 * 1024 } : undefined,
});
app.listen(PORT, HOST, (error) => {
  if (error) throw error;
  console.log(`Habitat server is ready on port ${PORT}`);
});
