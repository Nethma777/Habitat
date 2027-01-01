import { readFile } from 'node:fs/promises';
import { afterAll, expect, test } from 'vitest';
import { person, setup } from './helpers.js';

const { pool, browser } = setup();
afterAll(() => pool.end());

const contentOf = (writing) => ({ formatVersion: 1, style: {}, decorations: [], sections: [{ id: 'w', type: 'writing', title: 'My day', width: 'full', content: writing }] });
async function member() {
  const b = browser();
  await b.post('/api/signup').send(person());
  const { journal } = (await b.post('/api/journals').send({ name: 'J', year: 2027, cover: 'sky', theme: 'sky' })).body;
  return Object.assign(b, { journalId: journal.id });
}
const write = (b, date, changes) => b.post(`/api/journals/${b.journalId}/pages`).send({ type: 'diary', title: 'Dear diary', month: Number(date?.slice(5, 7)), date, content: contentOf({ text: '' }), ...changes });
const list = async (b) => (await b.get(`/api/journals/${b.journalId}`)).body.pages;

test('a diary page has a day, and a day can have several', async () => {
  const b = await member();
  const first = await write(b, '2027-06-04');
  expect(first.status).toBe(201);
  expect(first.body.page).toMatchObject({ type: 'diary', date: '2027-06-04', month: 6 });
  await write(b, '2027-06-04', { title: 'Later that day' });
  await write(b, '2027-06-05');
  expect((await b.get('/api/pages?date=2027-06-04')).body.pages.map((p) => [p.title, p.date])).toEqual([['Dear diary', '2027-06-04'], ['Later that day', '2027-06-04']]);
  expect((await b.get(`/api/pages/${first.body.page.id}`)).body.page.date).toBe('2027-06-04');
});
test('a diary page without a real day is refused, and so is one in the wrong month', async () => {
  const b = await member();
  for (const changes of [{ date: undefined }, { date: null }, { date: '2027-06-31' }, { date: 'today' }, { month: 7 }, { month: null }]) {
    expect((await write(b, '2027-06-04', changes)).status, JSON.stringify(changes)).toBe(400);
  }
  expect((await b.get('/api/pages?date=soon')).status).toBe(400);
  expect((await b.get('/api/pages')).status).toBe(400);
});
test('other pages have no day', async () => {
  const b = await member();
  const { page } = (await write(b, '2027-06-04', { type: 'blank', date: undefined })).body;
  expect(page.date).toBeNull();
  expect((await b.patch(`/api/pages/${page.id}`).send({ date: '2027-06-04' })).status).toBe(400);
});
test('diary pages stand in the order of their days', async () => {
  const b = await member();
  for (const date of ['2027-06-10', '2027-06-20', '2027-06-15', '2027-06-01']) await write(b, date);
  expect((await list(b)).map((p) => p.date.slice(8))).toEqual(['01', '10', '15', '20']);
});
test('the day can be changed, and the page moves with it', async () => {
  const b = await member();
  const { page } = (await write(b, '2027-06-04')).body;
  await write(b, '2027-05-20');
  const moved = await b.patch(`/api/pages/${page.id}`).send({ date: '2027-05-02' });
  expect(moved.body.page).toMatchObject({ date: '2027-05-02', month: 5, version: 1 });
  expect((await list(b)).map((p) => p.date)).toEqual(['2027-05-02', '2027-05-20']);
  expect((await b.patch(`/api/pages/${page.id}`).send({ date: '2027-02-30' })).status).toBe(400);
  expect((await b.patch(`/api/pages/${page.id}`).send({ month: 9 })).status).toBe(400); // it would no longer match its day
});
test('a copy keeps the day', async () => {
  const b = await member();
  const { page } = (await write(b, '2027-06-04')).body;
  expect((await b.post(`/api/pages/${page.id}/copy`)).body.page.date).toBe('2027-06-04');
});
test("the pages of a day are the person's own, and not the ones in the bin", async () => {
  const b = await member();
  const { page } = (await write(b, '2027-06-04')).body;
  expect((await (await member()).get('/api/pages?date=2027-06-04')).body.pages).toEqual([]);
  await b.post(`/api/pages/${page.id}/remove`);
  expect((await b.get('/api/pages?date=2027-06-04')).body.pages).toEqual([]);
});

const text = (words, ...marks) => ({ type: 'text', text: words, ...(marks.length && { marks: marks.map((type) => ({ type })) }) });
const line = (...content) => ({ type: 'paragraph', content });
const item = (...content) => ({ type: 'listItem', content });
const doc = (...content) => ({ doc: { type: 'doc', content } });

test('writing keeps bold, italic, headings, lists and every alphabet', async () => {
  const b = await member();
  const writing = {
    ...doc(
      { type: 'heading', attrs: { level: 3 }, content: [text('සුභ දවසක්')] },
      line(text('bold', 'bold'), text(' and '), text('both', 'bold', 'italic'), { type: 'hardBreak' }, text('مرحبا 🌸')),
      { type: 'paragraph' },
      { type: 'bulletList', content: [item(line(text('one'))), item(line(text('two')), { type: 'orderedList', attrs: { start: 1, type: null }, content: [item(line(text('deep')))] })] },
    ),
    prompt: 'What made you smile?',
  };
  const { page } = (await write(b, '2027-06-04', { content: contentOf(writing) })).body;
  expect((await b.get(`/api/pages/${page.id}`)).body.page.content.sections[0].content).toEqual(writing);
});
test('anything else in writing is refused', async () => {
  const b = await member();
  let deep = line(text('x'));
  for (let i = 0; i < 40; i += 1) deep = { type: 'bulletList', content: [item(deep)] };
  const wrong = {
    'a picture': doc({ type: 'image', attrs: { src: 'https://example.com/a.png' } }),
    'a link': doc(line({ type: 'text', text: 'x', marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }] })),
    'extra details on a mark': doc(line({ type: 'text', text: 'x', marks: [{ type: 'bold', attrs: { style: 'x' } }] })),
    'extra details': doc({ type: 'paragraph', attrs: { onclick: 'x' } }),
    'a wrong heading': doc({ type: 'heading', attrs: { level: 1 }, content: [text('x')] }),
    'words outside a line': doc(text('x')),
    'a list of words': doc({ type: 'bulletList', content: [line(text('x'))] }),
    'no content': doc(),
    'a very deep list': doc(deep),
    'too many words': doc(line(text('a'.repeat(100_001)))),
    'too many lines': doc(...Array.from({ length: 20_001 }, () => ({ type: 'paragraph' }))),
    'both kinds': { text: 'x', ...doc(line(text('x'))) },
    'neither kind': {},
    'a long question': { text: '', prompt: 'a'.repeat(301) },
  };
  for (const [name, writing] of Object.entries(wrong)) {
    expect((await write(b, '2027-06-04', { content: contentOf(writing) })).status, name).toBe(400);
  }
});
test('notes pages made by "Write about today" before diaries existed become diary pages', async () => {
  const b = await member();
  const make = async (title, month) => (await write(b, '2027-06-04', { type: 'blank', date: undefined, title, month })).body.page.id;
  const ids = [await make('4 June', 6), await make('31 June', 6), await make('4 June', 7), await make('June plans', 6), await make('1 May', null)];
  const [userId] = (await pool.query('SELECT user_id FROM journals WHERE id = $1', [b.journalId])).rows.map((r) => r.user_id);
  await pool.query("UPDATE pages SET created_at = '2027-06-04' WHERE id = ANY($1)", [ids]);
  const sql = await readFile(new URL('../migrations/005_photos_and_diary.sql', import.meta.url), 'utf8');
  await pool.query(`${sql.slice(sql.indexOf('UPDATE pages')).replace(/;\s*$/, '')} AND journals.user_id = ${userId}`);
  const { rows } = await pool.query('SELECT page_type, page_date FROM pages WHERE id = ANY($1) ORDER BY id', [ids]);
  expect(rows.map((r) => [r.page_type, r.page_date])).toEqual([['diary', '2027-06-04'], ...Array(4).fill(['blank', null])]);
});
