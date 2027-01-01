import { Router } from 'express';
import { transaction } from '../db.js';
import { readDate, readId, readJournalChanges, readNewJournal, readNewPage, readPageChanges, readPageSave } from './fields.js';

const publicJournal = (row) => ({
  id: row.id, name: row.name, year: row.year, cover: row.cover, theme: row.theme, isArchived: row.is_archived, pageCount: row.page_count ?? 0,
});
const pageSummary = (row) => ({ id: row.id, journalId: row.journal_id, type: row.page_type, title: row.title, month: row.month, date: row.page_date, version: row.version });
const fullPage = (row) => ({ ...pageSummary(row), content: row.content });

const ACTIVE = 'pages.removed_at IS NULL';
const IN_BIN = "pages.removed_at > now() - interval '30 days'";
const MINE = 'pages.journal_id IN (SELECT id FROM journals WHERE user_id = $2)';
const SUMMARY = 'id, journal_id, page_type, title, month, page_date, position, version';

const notFound = (res, thing) => res.status(404).json({ error: `This ${thing} can't be found. It may have been removed.` });
const wrong = (res, fields) => res.status(400).json({ error: 'Please check the marked fields.', fields });
const hasProblems = (fields) => Object.keys(fields).length > 0;

// Goals are records of their own, so a copied page starts with an empty goals list.
const withoutGoals = (content) => ({
  ...content,
  sections: content.sections.map((s) => (s.type === 'goals' ? { ...s, content: { ...s.content, items: [] } } : s)),
});

// Every route here runs after requireUser. Every query also names the user, so nobody reaches another person's work.
export function journalRoutes({ pool }) {
  const routes = Router();
  routes.param('id', (req, res, next, text) => {
    req.itemId = readId(text);
    if (!req.itemId) return notFound(res, 'page');
    next();
  });

  // Locks the journal, so two changes to the order of its pages wait for each other.
  const lockJournal = async (db, id, userId) =>
    (await db.query('SELECT * FROM journals WHERE id = $1 AND user_id = $2 FOR UPDATE', [id, userId])).rows[0];

  // Puts a page at a place among the pages of its journal and month, and numbers them again.
  // Without a place, it goes last, but a diary page goes where its day belongs.
  async function place(db, page, index) {
    const { rows } = await db.query(
      `SELECT id, page_date FROM pages WHERE journal_id = $1 AND month IS NOT DISTINCT FROM $2 AND id <> $3 AND ${ACTIVE} ORDER BY position, id`,
      [page.journal_id, page.month, page.id],
    );
    const ids = rows.map((row) => row.id);
    const later = page.page_date ? rows.findIndex((row) => row.page_date > page.page_date) : -1;
    ids.splice(index ?? (later === -1 ? ids.length : later), 0, page.id);
    await db.query('UPDATE pages SET position = list.place FROM unnest($1::int[]) WITH ORDINALITY AS list (id, place) WHERE pages.id = list.id', [ids]);
  }

  routes.get('/journals', async (req, res) => {
    const { rows } = await pool.query(
      `SELECT journals.*, count(pages.id)::int AS page_count FROM journals
       LEFT JOIN pages ON pages.journal_id = journals.id AND ${ACTIVE}
       WHERE user_id = $1 GROUP BY journals.id ORDER BY is_archived, journals.id DESC`,
      [req.user.id],
    );
    res.json({ journals: rows.map(publicJournal) });
  });

  routes.post('/journals', async (req, res) => {
    const { value, fields } = readNewJournal(req.body);
    if (hasProblems(fields)) return wrong(res, fields);
    const { rows } = await pool.query(
      'INSERT INTO journals (user_id, name, year, cover, theme) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [req.user.id, value.name, value.year, value.cover, value.theme],
    );
    res.status(201).json({ journal: publicJournal(rows[0]) });
  });

  routes.get('/journals/:id', async (req, res) => {
    const journal = (await pool.query('SELECT * FROM journals WHERE id = $1 AND user_id = $2', [req.itemId, req.user.id])).rows[0];
    if (!journal) return notFound(res, 'journal');
    const [pages, bin] = await Promise.all([
      pool.query(`SELECT ${SUMMARY} FROM pages WHERE journal_id = $1 AND ${ACTIVE} ORDER BY month NULLS FIRST, position, id`, [journal.id]),
      pool.query(
        `SELECT ${SUMMARY}, ceil(extract(epoch FROM removed_at + interval '30 days' - now()) / 86400)::int AS days_left
         FROM pages WHERE journal_id = $1 AND ${IN_BIN} ORDER BY removed_at DESC`,
        [journal.id],
      ),
    ]);
    res.json({
      journal: publicJournal({ ...journal, page_count: pages.rows.length }),
      pages: pages.rows.map(pageSummary),
      bin: bin.rows.map((row) => ({ ...pageSummary(row), daysLeft: row.days_left })),
    });
  });

  routes.patch('/journals/:id', async (req, res) => {
    const { value, fields } = readJournalChanges(req.body);
    if (hasProblems(fields)) return wrong(res, fields);
    const { rows } = await pool.query(
      `UPDATE journals SET name = COALESCE($3, name), year = COALESCE($4, year), cover = COALESCE($5, cover),
         theme = COALESCE($6, theme), is_archived = COALESCE($7, is_archived)
       WHERE id = $1 AND user_id = $2
       RETURNING *, (SELECT count(*)::int FROM pages WHERE journal_id = journals.id AND ${ACTIVE}) AS page_count`,
      [req.itemId, req.user.id, value.name, value.year, value.cover, value.theme, value.isArchived],
    );
    if (!rows.length) return notFound(res, 'journal');
    res.json({ journal: publicJournal(rows[0]) });
  });

  routes.delete('/journals/:id', async (req, res) => {
    const { rowCount } = await pool.query('DELETE FROM journals WHERE id = $1 AND user_id = $2', [req.itemId, req.user.id]);
    if (!rowCount) return notFound(res, 'journal');
    res.status(204).end();
  });

  routes.post('/journals/:id/pages', async (req, res) => {
    const { value, fields } = readNewPage(req.body);
    const page = await transaction(pool, async (db) => {
      if (!(await lockJournal(db, req.itemId, req.user.id))) return null;
      if (hasProblems(fields)) return undefined;
      const { rows } = await db.query(
        'INSERT INTO pages (journal_id, page_type, title, month, position, content, page_date) VALUES ($1, $2, $3, $4, 0, $5, $6) RETURNING *',
        [req.itemId, value.type, value.title, value.month, JSON.stringify(value.content), value.date ?? null],
      );
      await place(db, rows[0]);
      return rows[0];
    });
    if (page === null) return notFound(res, 'journal');
    if (!page) return wrong(res, fields);
    res.status(201).json({ page: fullPage(page) });
  });

  // The diary pages of one day, from every journal.
  routes.get('/pages', async (req, res) => {
    const { value, fields } = readDate(req.query);
    if (hasProblems(fields)) return wrong(res, fields);
    const { rows } = await pool.query(
      `SELECT pages.* FROM pages JOIN journals ON journals.id = journal_id WHERE user_id = $1 AND page_date = $2 AND ${ACTIVE} ORDER BY pages.id`,
      [req.user.id, value.date],
    );
    res.json({ pages: rows.map(pageSummary) });
  });

  const findPage = async (db, req, state = ACTIVE) =>
    (await db.query(`SELECT *, (SELECT year FROM journals WHERE id = journal_id) AS year FROM pages WHERE id = $1 AND ${MINE} AND ${state}`, [req.itemId, req.user.id])).rows[0];

  routes.get('/pages/:id', async (req, res) => {
    const page = await findPage(pool, req);
    if (!page) return notFound(res, 'page');
    res.json({ page: { ...fullPage(page), year: page.year } });
  });

  routes.put('/pages/:id', async (req, res) => {
    const { value, fields } = readPageSave(req.body);
    if (!hasProblems(fields)) {
      const { rows } = await pool.query(
        `UPDATE pages SET title = $4, content = $5, version = version + 1, updated_at = now()
         WHERE id = $1 AND ${MINE} AND version = $3 AND ${ACTIVE} RETURNING version`,
        [req.itemId, req.user.id, value.version, value.title, JSON.stringify(value.content)],
      );
      if (rows.length) return res.json({ version: rows[0].version });
    }
    const page = await findPage(pool, req);
    if (!page) return notFound(res, 'page');
    if (hasProblems(fields)) return wrong(res, fields);
    res.status(409).json({ error: 'This page was also changed somewhere else.', page: fullPage(page) });
  });

  routes.patch('/pages/:id', async (req, res) => {
    const { value, fields } = readPageChanges(req.body);
    const page = await transaction(pool, async (db) => {
      const found = await findPage(db, req);
      if (!found) return null;
      // The day and the month of a diary page always match, so only the day can be changed.
      if (value.date !== undefined && !found.page_date) fields.date = 'Only a diary page has a day.';
      if (value.month !== undefined && found.page_date) fields.month = 'Change the day of this page instead.';
      if (hasProblems(fields)) return undefined;
      const month = value.date ? Number(value.date.slice(5, 7)) : value.month === undefined ? found.month : value.month;
      const target = value.journalId ?? found.journal_id;
      if (!(await lockJournal(db, target, req.user.id))) return null;
      const { rows } = await db.query(
        `UPDATE pages SET title = COALESCE($2, title), month = $3, journal_id = $4, version = version + $5::int, page_date = COALESCE($6, page_date), updated_at = now()
         WHERE id = $1 AND ${ACTIVE} RETURNING *`,
        [found.id, value.title, month, target, value.title === undefined ? 0 : 1, value.date],
      );
      if (!rows.length) return null;
      const moved = rows[0].journal_id !== found.journal_id || rows[0].month !== found.month || rows[0].page_date !== found.page_date;
      if (moved || value.position !== undefined) await place(db, rows[0], value.position);
      return rows[0];
    });
    if (page === null) return notFound(res, 'page');
    if (!page) return wrong(res, fields);
    res.json({ page: pageSummary(page) });
  });

  routes.post('/pages/:id/copy', async (req, res) => {
    const copy = await transaction(pool, async (db) => {
      const original = await findPage(db, req);
      if (!original) return null;
      await lockJournal(db, original.journal_id, req.user.id);
      const { rows } = await db.query(
        'INSERT INTO pages (journal_id, page_type, title, month, position, content, page_date) VALUES ($1, $2, $3, $4, 0, $5, $6) RETURNING *',
        [original.journal_id, original.page_type, `${original.title.slice(0, 75)} copy`, original.month, JSON.stringify(withoutGoals(original.content)), original.page_date],
      );
      const { rows: before } = await db.query(
        `SELECT count(*)::int AS count FROM pages WHERE journal_id = $1 AND month IS NOT DISTINCT FROM $2 AND id <> $3 AND ${ACTIVE}
         AND (position, id) <= ($4, $5)`,
        [original.journal_id, original.month, rows[0].id, original.position, original.id],
      );
      await place(db, rows[0], before[0].count);
      return rows[0];
    });
    if (!copy) return notFound(res, 'page');
    res.status(201).json({ page: pageSummary(copy) });
  });

  routes.post('/pages/:id/remove', async (req, res) => {
    const { rowCount } = await pool.query(`UPDATE pages SET removed_at = now() WHERE id = $1 AND ${MINE} AND ${ACTIVE}`, [req.itemId, req.user.id]);
    if (!rowCount) return notFound(res, 'page');
    res.status(204).end();
  });

  routes.post('/pages/:id/restore', async (req, res) => {
    const done = await transaction(pool, async (db) => {
      const page = await findPage(db, req, IN_BIN);
      if (!page) return false;
      await lockJournal(db, page.journal_id, req.user.id);
      await db.query('UPDATE pages SET removed_at = NULL WHERE id = $1', [page.id]);
      await place(db, page, Math.max(0, page.position - 1));
      return true;
    });
    if (!done) return notFound(res, 'page');
    res.status(204).end();
  });

  routes.delete('/pages/:id', async (req, res) => {
    const { rowCount } = await pool.query(`DELETE FROM pages WHERE id = $1 AND ${MINE} AND removed_at IS NOT NULL`, [req.itemId, req.user.id]);
    if (rowCount) return res.status(204).end();
    if (!(await findPage(pool, req))) return notFound(res, 'page');
    res.status(409).json({ error: 'Move the page to the bin first.' });
  });

  return routes;
}
