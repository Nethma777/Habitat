import express, { Router } from 'express';
import { transaction } from '../db.js';
import { readId } from '../journals/fields.js';
import { PhotoProblem, preparePhoto } from './prepare.js';

const MB = 1024 * 1024;
const LARGEST_FILE = 10 * MB;
const FULL = 'Your photo space is full. Delete photos or pages you no longer need. The space comes back a week after a photo is no longer on any page.';

// Every route here runs after requireUser. A photo is only ever found together with its owner.
export function photoRoutes({ pool, photoStore, perUpload, photoSpace = 500 * MB }) {
  const routes = Router();
  const usedBy = async (db, userId) => (await db.query('SELECT COALESCE(sum(bytes), 0)::int AS used FROM photos WHERE user_id = $1', [userId])).rows[0].used;

  routes.get('/photos', async (req, res) => {
    res.json({ space: { used: await usedBy(pool, req.user.id), limit: photoSpace } });
  });

  routes.post('/photos', perUpload, express.raw({ type: () => true, limit: LARGEST_FILE }), async (req, res) => {
    if (!Buffer.isBuffer(req.body)) return res.status(400).json({ error: 'Choose a photo.' });
    if ((await usedBy(pool, req.user.id)) >= photoSpace) return res.status(409).json({ error: FULL });
    const { bytes, width, height } = await preparePhoto(req.body);
    const key = await photoStore.put(bytes);
    let saved;
    try {
      saved = await transaction(pool, async (db) => {
        // Holding the person's row makes two photos at the same moment wait for each other.
        await db.query('SELECT 1 FROM users WHERE id = $1 FOR UPDATE', [req.user.id]);
        const used = (await usedBy(db, req.user.id)) + bytes.length;
        if (used > photoSpace) return null;
        const { rows } = await db.query(
          'INSERT INTO photos (user_id, storage_key, bytes, width, height) VALUES ($1, $2, $3, $4, $5) RETURNING id',
          [req.user.id, key, bytes.length, width, height],
        );
        return { photo: { id: rows[0].id, width, height }, space: { used, limit: photoSpace } };
      });
    } finally {
      if (!saved) await photoStore.remove(key);
    }
    if (!saved) return res.status(409).json({ error: FULL });
    res.status(201).json(saved);
  });

  routes.get('/photos/:id', async (req, res) => {
    const { rows } = await pool.query('SELECT storage_key FROM photos WHERE id = $1 AND user_id = $2', [readId(req.params.id), req.user.id]);
    if (!rows.length) return res.status(404).json({ error: "This photo can't be found." });
    const bytes = await photoStore.get(rows[0].storage_key);
    res.set({ 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'", 'Cross-Origin-Resource-Policy': 'same-origin' });
    res.type('image/webp').send(bytes);
  });

  routes.use('/photos', (error, req, res, next) => {
    if (error instanceof PhotoProblem) return res.status(400).json({ error: error.message });
    if (error.status === 413) return res.status(413).json({ error: 'This photo is over 10 MB. Choose a smaller one.' });
    next(error);
  });
  return routes;
}
