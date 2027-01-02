import express from 'express';
import { accountRoutes } from './accounts/routes.js';
import { createSessions } from './accounts/sessions.js';
import { createLimits } from './accounts/limits.js';
import { journalRoutes } from './journals/routes.js';
import { photoRoutes } from './photos/routes.js';
import { privacyRoutes } from './privacy/routes.js';
import { safeHeaders, screens } from './screens.js';
import { trackingRoutes } from './tracking/routes.js';

// limitStore keeps counts of tries outside this server. later is told about work that goes on after an answer.
export function createApp({ pool, mailer, photoStore, appUrl, secureCookies = false, limits, clientFolder, trustProxy = false, limitStore, later = () => {} }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy); // how many of the hosting company's computers stand in front of this one
  app.use(safeHeaders({ isHttps: secureCookies }));

  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store'); // never keep private answers in a browser cache
    const from = req.get('Origin');
    if (!['GET', 'HEAD'].includes(req.method) && from && from !== appUrl) {
      return res.status(403).json({ error: 'This request came from another website.' });
    }
    next();
  });
  const sessions = createSessions({ pool, secureCookies });
  const { perUpload, perExport, perPassword } = createLimits(limits, limitStore);
  app.use('/api/photos', sessions.requireOpen);
  app.use('/api', photoRoutes({ pool, photoStore, perUpload, photoSpace: limits?.photoSpace }));
  // Older pages hold their photos inside, so they may be large, but only for someone who is logged in.
  app.use(['/api/journals', '/api/pages'], sessions.requireOpen, express.json({ limit: '12mb' }));
  app.use(express.json({ limit: '20kb' }));

  app.use('/api', privacyRoutes({ pool, photoStore, mailer, sessions, perPassword, perExport, later }));
  app.use('/api', accountRoutes({ pool, mailer, appUrl, limits, limitStore, sessions, later }));
  app.use('/api', journalRoutes({ pool }));
  app.use(['/api/days', '/api/habits', '/api/moods', '/api/goals'], sessions.requireOpen);
  app.use('/api', trackingRoutes({ pool }));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
  if (clientFolder) app.use(screens(clientFolder));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.status === 413) return res.status(413).json({ error: 'This page is too big to save. Try removing a photo.' });
    if (error.status >= 400 && error.status < 500) return res.status(error.status).json({ error: 'That request could not be read.' });
    console.error(error.stack); // what went wrong, never what the person typed
    res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
  });
  return app;
}
