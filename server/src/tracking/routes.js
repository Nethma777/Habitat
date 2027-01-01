import { Router } from 'express';
import { readId } from '../journals/fields.js';
import { readEntry, readGoalChanges, readHabitChanges, readMood, readNewGoal, readNewHabit } from './fields.js';
import { addDays, daysBetween, isDay, levelOf, periodOf, todayIn } from './rules.js';

const MOST_HABITS = 100;
const LONGEST_RANGE = 400;

const publicHabit = (row) => ({
  id: row.id, name: row.name, color: row.color, type: row.type, unit: row.unit, direction: row.direction, target: row.target_value,
  suggestions: row.suggestions_on, startDate: row.start_date, archivedOn: row.archived_on, isArchived: row.archived_on !== null, previous: row.previous ?? null,
});

const notFound = (res, thing) => res.status(404).json({ error: `This ${thing} can't be found. It may have been removed.` });
const wrong = (res, fields) => res.status(400).json({ error: Object.values(fields)[0], fields });
const hasProblems = (fields) => Object.keys(fields).length > 0;

// The dates after a goal's own, where an unfinished goal can go.
const nextPeriod = (goal, weekStart) =>
  (goal.period === 'week' ? [addDays(goal.end_date, 1), addDays(goal.end_date, 7)] : periodOf(goal.period, addDays(goal.end_date, 1), weekStart));

// Every route here runs after requireUser. Every query also names the user, so nobody reaches another person's history.
export function trackingRoutes({ pool }) {
  const routes = Router();
  routes.param('id', (req, res, next, text) => {
    req.itemId = readId(text);
    if (!req.itemId) return notFound(res, 'item');
    next();
  });
  routes.param('day', (req, res, next, day) => {
    if (!isDay(day)) return res.status(400).json({ error: 'That day does not exist.' });
    if (day > todayIn(req.user.time_zone)) return res.status(400).json({ error: 'You can fill in today or any earlier day.' });
    next();
  });

  // Finds goals and, for those linked to a habit, counts the days that were done (rule C-4).
  async function findGoals(user, where, values) {
    const { rows: goals } = await pool.query(
      `SELECT goals.*, EXISTS (SELECT 1 FROM goals AS later WHERE later.carried_from = goals.id) AS is_carried
       FROM goals WHERE user_id = $1 AND ${where} ORDER BY id`,
      [user.id, ...values],
    );
    const habitIds = [...new Set(goals.map((goal) => goal.habit_id).filter(Boolean))];
    const { rows: entries } = habitIds.length
      ? await pool.query(
          `SELECT habit_id, entry_date, value, type, direction, target_value AS target,
             lag(value) OVER (PARTITION BY habit_id ORDER BY entry_date) AS previous
           FROM entries JOIN habits ON habits.id = habit_id WHERE user_id = $1 AND habit_id = ANY($2)`,
          [user.id, habitIds],
        )
      : { rows: [] };
    const done = entries.filter((entry) => levelOf(entry, entry.value, entry.previous) === 3);
    return goals.map((goal) => {
      const doneDays = goal.habit_id
        ? done.filter((e) => e.habit_id === goal.habit_id && e.entry_date >= goal.start_date && e.entry_date <= goal.end_date).length
        : null;
      return {
        id: goal.id, title: goal.title, category: goal.category, period: goal.period, start: goal.start_date, end: goal.end_date,
        nextEnd: nextPeriod(goal, user.week_start)[1], habitId: goal.habit_id, targetDays: goal.habit_id && goal.target_days, doneDays,
        isDone: goal.habit_id ? doneDays >= goal.target_days : goal.completed_at !== null, isCarried: goal.is_carried,
      };
    });
  }
  const findGoal = async (user, id) => (await findGoals(user, 'id = $2', [id]))[0];

  // Everything that happened between two days, in one answer.
  routes.get('/days', async (req, res) => {
    const { from, to } = req.query;
    if (!isDay(from) || !isDay(to) || to < from || daysBetween(from, to) > LONGEST_RANGE) {
      return res.status(400).json({ error: 'Choose up to 400 days.' });
    }
    const range = [req.user.id, from, to];
    const [habits, entries, moods, goals] = await Promise.all([
      pool.query(
        `SELECT *, (SELECT value FROM entries WHERE habit_id = habits.id AND entry_date < $2 ORDER BY entry_date DESC LIMIT 1) AS previous
         FROM habits WHERE user_id = $1 ORDER BY id`,
        [req.user.id, from],
      ),
      pool.query(
        `SELECT entries.* FROM entries JOIN habits ON habits.id = habit_id
         WHERE user_id = $1 AND entry_date BETWEEN $2 AND $3 ORDER BY entry_date`,
        range,
      ),
      pool.query('SELECT * FROM moods WHERE user_id = $1 AND mood_date BETWEEN $2 AND $3', range),
      findGoals(req.user, 'end_date >= $2 AND start_date <= $3', [from, to]),
    ]);
    const byHabit = {};
    for (const { habit_id: id, entry_date: day, value, note } of entries.rows) (byHabit[id] ??= {})[day] = { value, note };
    res.json({
      habits: habits.rows.map(publicHabit),
      entries: byHabit,
      moods: Object.fromEntries(moods.rows.map(({ mood_date: day, mood, note }) => [day, { mood, note }])),
      goals,
    });
  });

  routes.post('/habits', async (req, res) => {
    const { value, fields } = readNewHabit(req.body);
    if (hasProblems(fields)) return wrong(res, fields);
    const { rows } = await pool.query(
      `INSERT INTO habits (user_id, name, color, type, unit, direction, target_value, suggestions_on, start_date)
       SELECT $1, $2, $3, $4, $5, $6, $7, $8, $9 WHERE (SELECT count(*) FROM habits WHERE user_id = $1) < ${MOST_HABITS} RETURNING *`,
      [req.user.id, value.name, value.color, value.type, value.unit, value.direction, value.target, value.suggestions, todayIn(req.user.time_zone)],
    );
    if (!rows.length) return res.status(409).json({ error: `You can have up to ${MOST_HABITS} habits. Delete one you no longer need first.` });
    res.status(201).json({ habit: publicHabit(rows[0]) });
  });

  const findHabit = async (req) => (await pool.query('SELECT * FROM habits WHERE id = $1 AND user_id = $2', [req.itemId, req.user.id])).rows[0];

  routes.patch('/habits/:id', async (req, res) => {
    const habit = await findHabit(req);
    if (!habit) return notFound(res, 'habit');
    const { value, fields } = readHabitChanges(req.body);
    if (habit.type === 'check') for (const key of ['unit', 'direction', 'target']) delete value[key];
    else if (value.direction === null) fields.direction = 'Choose more or less.';
    if (hasProblems(fields)) return wrong(res, fields);
    const next = (key, column) => (value[key] === undefined ? habit[column] : value[key]);
    const archivedOn = value.isArchived === undefined ? habit.archived_on : value.isArchived ? habit.archived_on ?? todayIn(req.user.time_zone) : null;
    const { rows } = await pool.query(
      `UPDATE habits SET name = $3, color = $4, unit = $5, direction = $6, target_value = $7, suggestions_on = $8, archived_on = $9
       WHERE id = $1 AND user_id = $2 RETURNING *`,
      [habit.id, req.user.id, next('name', 'name'), next('color', 'color'), next('unit', 'unit'), next('direction', 'direction'),
        next('target', 'target_value'), next('suggestions', 'suggestions_on'), archivedOn],
    );
    if (!rows.length) return notFound(res, 'habit');
    res.json({ habit: publicHabit(rows[0]) });
  });

  routes.delete('/habits/:id', async (req, res) => {
    const { rowCount } = await pool.query('DELETE FROM habits WHERE id = $1 AND user_id = $2', [req.itemId, req.user.id]);
    if (!rowCount) return notFound(res, 'habit');
    res.status(204).end();
  });

  // Logging answers with the goals that follow this habit, so their count is right at once.
  const linkedGoals = async (req) => ({ goals: await findGoals(req.user, 'habit_id = $2', [req.itemId]) });

  routes.put('/habits/:id/entries/:day', async (req, res) => {
    const habit = await findHabit(req);
    if (!habit) return notFound(res, 'habit');
    const { value, fields } = readEntry(req.body, habit.type);
    if (hasProblems(fields)) return wrong(res, fields);
    const { day } = req.params;
    const { rowCount } = await pool.query(
      `INSERT INTO entries (habit_id, entry_date, value, note) SELECT id, $3, $4, $5 FROM habits WHERE id = $1 AND user_id = $2
       ON CONFLICT (habit_id, entry_date) DO UPDATE SET value = excluded.value, note = excluded.note`,
      [habit.id, req.user.id, day, value.value, value.note],
    );
    if (!rowCount) return notFound(res, 'habit');
    // Filling in a day before the habit began means it began then.
    await pool.query('UPDATE habits SET start_date = $3 WHERE id = $1 AND user_id = $2 AND start_date > $3', [habit.id, req.user.id, day]);
    res.json(await linkedGoals(req));
  });

  routes.delete('/habits/:id/entries/:day', async (req, res) => {
    if (!(await findHabit(req))) return notFound(res, 'habit');
    await pool.query(
      'DELETE FROM entries USING habits WHERE habits.id = habit_id AND habit_id = $1 AND user_id = $2 AND entry_date = $3',
      [req.itemId, req.user.id, req.params.day],
    );
    res.json(await linkedGoals(req));
  });

  routes.put('/moods/:day', async (req, res) => {
    const { value, fields } = readMood(req.body);
    if (hasProblems(fields)) return wrong(res, fields);
    await pool.query(
      `INSERT INTO moods (user_id, mood_date, mood, note) VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, mood_date) DO UPDATE SET mood = excluded.mood, note = excluded.note`,
      [req.user.id, req.params.day, value.mood, value.note],
    );
    res.status(204).end();
  });
  routes.delete('/moods/:day', async (req, res) => {
    await pool.query('DELETE FROM moods WHERE user_id = $1 AND mood_date = $2', [req.user.id, req.params.day]);
    res.status(204).end();
  });

  // A goal may only follow one of the person's own habits, for no more days than its period has.
  async function checkLink(user, { habitId, targetDays }, start, end) {
    if (!habitId) return {};
    const { rowCount } = await pool.query('SELECT 1 FROM habits WHERE id = $1 AND user_id = $2', [habitId, user.id]);
    if (!rowCount) return { habitId: 'Choose one of your habits.' };
    const most = daysBetween(start, end) + 1;
    return targetDays && targetDays <= most ? {} : { targetDays: `Choose from 1 to ${most} days.` };
  }

  routes.post('/goals', async (req, res) => {
    const { value, fields } = readNewGoal(req.body);
    if (hasProblems(fields)) return wrong(res, fields);
    const [start, end] = periodOf(value.period, value.date, req.user.week_start);
    const linkProblems = await checkLink(req.user, value, start, end);
    if (hasProblems(linkProblems)) return wrong(res, linkProblems);
    const { rows } = await pool.query(
      `INSERT INTO goals (user_id, habit_id, title, category, period, start_date, end_date, target_days)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      [req.user.id, value.habitId, value.title, value.category, value.period, start, end, value.habitId && value.targetDays],
    );
    res.status(201).json({ goal: await findGoal(req.user, rows[0].id) });
  });

  const rawGoal = async (req) => (await pool.query('SELECT * FROM goals WHERE id = $1 AND user_id = $2', [req.itemId, req.user.id])).rows[0];

  routes.patch('/goals/:id', async (req, res) => {
    const goal = await rawGoal(req);
    if (!goal) return notFound(res, 'goal');
    const { value, fields } = readGoalChanges(req.body);
    if (hasProblems(fields)) return wrong(res, fields);
    const link = {
      habitId: value.habitId === undefined ? goal.habit_id : value.habitId,
      targetDays: value.targetDays === undefined ? goal.target_days : value.targetDays,
    };
    const linkProblems = await checkLink(req.user, link, goal.start_date, goal.end_date);
    if (hasProblems(linkProblems)) return wrong(res, linkProblems);
    await pool.query(
      `UPDATE goals SET title = COALESCE($3, title), category = COALESCE($4, category), habit_id = $5, target_days = $6,
         completed_at = CASE WHEN $7::boolean IS NULL THEN completed_at WHEN $7 THEN COALESCE(completed_at, now()) END
       WHERE id = $1 AND user_id = $2`,
      [goal.id, req.user.id, value.title, value.category, link.habitId, link.habitId && link.targetDays, value.isDone],
    );
    const changed = await findGoal(req.user, goal.id);
    if (!changed) return notFound(res, 'goal');
    res.json({ goal: changed });
  });

  routes.delete('/goals/:id', async (req, res) => {
    const { rowCount } = await pool.query('DELETE FROM goals WHERE id = $1 AND user_id = $2', [req.itemId, req.user.id]);
    if (!rowCount) return notFound(res, 'goal');
    res.status(204).end();
  });

  // Brings an unfinished goal along to the next week, month or year. The original stays where it was.
  routes.post('/goals/:id/carry', async (req, res) => {
    const goal = await findGoal(req.user, req.itemId);
    if (!goal) return notFound(res, 'goal');
    if (goal.isDone) return res.status(409).json({ error: 'This goal is already finished.' });
    const raw = await rawGoal(req);
    if (!raw) return notFound(res, 'goal');
    const [start, end] = nextPeriod(raw, req.user.week_start);
    const target = raw.target_days && Math.min(raw.target_days, daysBetween(start, end) + 1); // February is shorter
    await pool.query(
      `INSERT INTO goals (user_id, habit_id, title, category, period, start_date, end_date, target_days, carried_from)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (carried_from) DO NOTHING`,
      [req.user.id, raw.habit_id, raw.title, raw.category, raw.period, start, end, target, raw.id],
    );
    const [copy] = await findGoals(req.user, 'carried_from = $2', [raw.id]);
    res.status(201).json({ goal: copy });
  });

  return routes;
}
