import { Readable } from 'node:stream';
import { ZipFile } from 'yazl';
import { indexHtml, pageHtml, trackingHtml } from './html.js';

const PAGE = `pages.id, journal_id AS "journalId", page_type AS type, title, month, page_date AS date, removed_at AS "removedAt", version,
  pages.created_at AS "createdAt", pages.updated_at AS "updatedAt"`;

// Makes one ZIP with everything a person has put into Habitat. It is made while it downloads and
// is never kept on the server, so there is no link that could be found later.
export async function exportAll({ pool, photoStore, user }) {
  const all = async (sql) => (await pool.query(sql, [user.id])).rows;
  const journals = await all('SELECT id, name, year, cover, theme, is_archived AS "isArchived", created_at AS "createdAt" FROM journals WHERE user_id = $1 ORDER BY year, id');
  const pages = await all(`SELECT ${PAGE} FROM pages JOIN journals ON journals.id = journal_id WHERE user_id = $1 ORDER BY journal_id, month NULLS FIRST, position, pages.id`);
  const photos = await all('SELECT id, storage_key, width, height, created_at AS "createdAt" FROM photos WHERE user_id = $1 ORDER BY id');
  const tracking = {
    habits: await all('SELECT id, name, color, type, unit, direction, target_value AS target, start_date AS "startDate", archived_on AS "archivedOn" FROM habits WHERE user_id = $1 ORDER BY id'),
    entries: await all('SELECT habit_id AS "habitId", entry_date AS day, value, note FROM entries JOIN habits ON habits.id = habit_id WHERE user_id = $1 ORDER BY habit_id, entry_date'),
    moods: await all('SELECT mood_date AS day, mood, note FROM moods WHERE user_id = $1 ORDER BY mood_date'),
    goals: await all('SELECT id, title, category, period, start_date AS "startDate", end_date AS "endDate", habit_id AS "habitId", target_days AS "targetDays", completed_at AS "completedAt" FROM goals WHERE user_id = $1 ORDER BY start_date, id'),
  };
  // Pages can be large, so they are read one at a time. One deleted during the download is left empty.
  const contentOf = async (id) => (await pool.query('SELECT content FROM pages WHERE id = $1', [id])).rows[0]?.content ?? { sections: [], decorations: [] };

  async function* data() {
    const { name, email, time_zone: timeZone, week_start: weekStart, text_size: textSize, reduced_motion: reducedMotion, created_at: createdAt } = user;
    const first = { account: { name, email, timeZone, weekStart, textSize, reducedMotion, createdAt }, journals, ...tracking, photos: photos.map(({ storage_key: key, ...photo }) => photo) };
    yield `${JSON.stringify(first, null, 1).slice(0, -2)},\n "pages": [`;
    for (const [i, page] of pages.entries()) yield `${i ? ',' : ''}\n${JSON.stringify({ ...page, content: await contentOf(page.id) })}`;
    yield ']\n}\n';
  }

  const zip = new ZipFile();
  const fail = (error) => zip.outputStream.destroy(error);
  const addLater = (name, read, options) =>
    zip.addReadStreamLazy(name, options, (done) => read().then((bytes) => done(null, Readable.from([bytes])), done));
  zip.on('error', fail);
  zip.addBuffer(Buffer.from(indexHtml(user.name, journals, pages)), 'index.html');
  zip.addBuffer(Buffer.from(trackingHtml(tracking)), 'tracking.html');
  for (const page of pages) addLater(`pages/${page.id}.html`, async () => Buffer.from(pageHtml({ ...page, content: await contentOf(page.id) })), {});
  for (const photo of photos) addLater(`photos/${photo.id}.webp`, () => photoStore.get(photo.storage_key), { compress: false });
  zip.addReadStreamLazy('data.json', {}, (done) => done(null, Readable.from(data())));
  zip.end();
  return zip.outputStream;
}
