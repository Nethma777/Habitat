import { createApp } from './app.js';
import { createPool } from './db.js';
import { createMailer } from './mailer.js';
import { migrate } from './migrate.js';
import { tidyUp } from './tidyUp.js';

const { DATABASE_URL, SMTP_URL, MAIL_FROM, APP_URL, PORT = 3001 } = process.env;
const pool = createPool(DATABASE_URL);
pool.on('error', (error) => console.error('Lost a database connection:', error.code));
await migrate(pool);

// Once an hour, and at the start.
const clean = () => tidyUp(pool).catch((error) => console.error('Could not clear old things:', error.code));
await clean();
setInterval(clean, 60 * 60 * 1000).unref();

const app = createApp({
  pool,
  mailer: createMailer({ smtpUrl: SMTP_URL, from: MAIL_FROM }),
  appUrl: APP_URL,
  secureCookies: APP_URL.startsWith('https:'),
});
app.listen(PORT, '127.0.0.1', (error) => {
  if (error) throw error;
  console.log(`Habitat server is ready on port ${PORT}`);
});
