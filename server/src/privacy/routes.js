import { Router } from 'express';
import { pipeline } from 'node:stream/promises';
import { readPassword } from '../accounts/fields.js';
import { passwordMatches } from '../accounts/secrets.js';
import { publicUser } from '../accounts/user.js';
import { transaction } from '../db.js';
import { deleteFiles } from '../tidyUp.js';
import { todayIn } from '../tracking/rules.js';
import { exportAll } from './export.js';
import { createLock, isPin } from './lock.js';

const wrong = (res, fields) => res.status(400).json({ error: 'Please check the marked fields.', fields });

export function privacyRoutes({ pool, photoStore, mailer, sessions, perPassword, perExport, later }) {
  const routes = Router();
  const lock = createLock({ pool });
  const { requireUser, requireOpen } = sessions;
  const sendUser = async (req, res) => {
    const { user } = await sessions.find(req);
    res.json({ user: publicUser(user) });
  };
  // Changing the lock or deleting everything needs the password again, in case the device was left open.
  const requirePassword = async (req, res, next) =>
    ((await passwordMatches(req.user.password_hash, readPassword(req.body?.password))) ? next() : wrong(res, { password: 'This password is not right.' }));

  routes.post('/lock', requireUser, async (req, res) => {
    await lock.close(req.user.sessionId);
    res.status(204).end();
  });
  routes.post('/active', requireUser, async (req, res) => {
    await lock.stayOpen(req.user.sessionId);
    res.status(204).end();
  });
  routes.post('/unlock', requireUser, perPassword, async (req, res) => {
    if (req.body?.password !== undefined) {
      if (!(await passwordMatches(req.user.password_hash, readPassword(req.body.password)))) return res.status(403).json({ error: 'This password is not right.' });
      await lock.accept(req.user);
    } else {
      const triesLeft = await lock.tryPin(req.user, req.body?.pin);
      if (triesLeft === 0) return res.status(403).json({ error: 'That was five wrong tries. Please use your password.', triesLeft });
      if (triesLeft !== null) return res.status(403).json({ error: `That PIN is not right. You have ${triesLeft} more ${triesLeft === 1 ? 'try' : 'tries'}.`, triesLeft });
    }
    await sendUser(req, res);
  });

  routes.put('/me/pin', requireOpen, perPassword, (req, res, next) => (isPin(req.body?.pin) ? next() : wrong(res, { pin: 'Use 4 to 6 digits.' })), requirePassword, async (req, res) => {
    await lock.setPin(req.user, req.body.pin);
    await sendUser(req, res);
  });
  routes.delete('/me/pin', requireOpen, perPassword, requirePassword, async (req, res) => {
    await lock.setPin(req.user, null);
    await sendUser(req, res);
  });

  routes.get('/export', requireOpen, perExport, async (req, res) => {
    const zip = await exportAll({ pool, photoStore, user: req.user });
    res.type('application/zip').attachment(`habitat-${todayIn(req.user.time_zone)}.zip`);
    try {
      await pipeline(zip, res); // if something goes wrong halfway, the browser sees a failed download, not a broken file
    } catch (error) {
      if (error.code !== 'ERR_STREAM_PREMATURE_CLOSE') console.error('A download stopped:', error.code ?? error.name);
    }
  });

  routes.delete('/me', requireOpen, perPassword, requirePassword, async (req, res) => {
    const { id, name, email } = req.user;
    await transaction(pool, async (db) => {
      // Holding the person's row makes a photo that is just arriving wait, and then fail.
      await db.query('SELECT 1 FROM users WHERE id = $1 FOR UPDATE', [id]);
      await db.query('INSERT INTO files_to_delete (storage_key) SELECT storage_key FROM photos WHERE user_id = $1', [id]);
      await db.query('DELETE FROM users WHERE id = $1', [id]); // everything that belongs to the person goes with it
    });
    await sessions.end(req, res);
    res.status(204).end();
    // Anything that fails here is tried again every hour.
    later(deleteFiles(pool, photoStore).catch((error) => console.error('Could not delete a file yet:', error.code)));
    const goodbye = mailer
      .send({ to: email, subject: 'Your Habitat account is deleted', text: `Hi ${name},\n\nYour Habitat account and everything in it are deleted. Thank you for writing with us.\n\nIf you didn't do this, someone else knows your password. Please change it anywhere else you use it.` })
      .catch((error) => console.error('An email could not be sent:', error.code ?? error.name));
    later(goodbye);
  });
  return routes;
}
