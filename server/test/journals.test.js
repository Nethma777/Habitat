import { afterAll, expect, test } from 'vitest';
import { person, setup } from './helpers.js';

const { pool, photoStore, browser } = setup();
afterAll(() => pool.end());

const JOURNAL = { name: 'My 2027', year: 2027, cover: 'bouquet', theme: 'bluebell' };
const content = (text = 'hello') => ({
  formatVersion: 1,
  style: { paper: 'dotted', paperColor: '#FBFAFC', colours: 'bluebell' },
  sections: [
    { id: 'n', type: 'writing', title: 'Notes', width: 'half', content: { text } },
    { id: 'g', type: 'goals', title: 'Goals', width: 'half', content: { items: [{ id: 'a', text: 'Read', done: true }] } },
  ],
  decorations: [{ id: 's', kind: 'sticker', asset: 'flower-blue', x: 1, y: 2, width: 30, height: 30, angle: 0, content: {} }],
});
async function member() {
  const b = browser();
  await b.post('/api/signup').send(person());
  return b;
}
const makeJournal = async (b, changes) => (await b.post('/api/journals').send({ ...JOURNAL, ...changes })).body.journal;
const makePage = async (b, journalId, changes) =>
  (await b.post(`/api/journals/${journalId}/pages`).send({ type: 'blank', title: 'Page', month: null, content: content(), ...changes })).body.page;
const contents = async (b, id) => (await b.get(`/api/journals/${id}`)).body;
const titles = async (b, id) => (await contents(b, id)).pages.map((p) => p.title);

test('journals can be made, listed, changed and archived', async () => {
  const b = await member();
  const made = await b.post('/api/journals').send(JOURNAL);
  expect(made.status).toBe(201);
  expect(made.body.journal).toEqual({ id: expect.any(Number), ...JOURNAL, isArchived: false, pageCount: 0 });
  const { id } = made.body.journal;
  const changed = await b.patch(`/api/journals/${id}`).send({ name: 'Diary', cover: 'sky', isArchived: true });
  expect(changed.body.journal).toMatchObject({ name: 'Diary', cover: 'sky', isArchived: true, theme: 'bluebell' });
  await makeJournal(b, { name: 'Second' });
  expect((await b.get('/api/journals')).body.journals.map((j) => j.name)).toEqual(['Second', 'Diary']);
});

test.each([['name', ' '], ['name', 'a'.repeat(81)], ['year', 1800], ['year', '2027'], ['cover', 'x'], ['theme', null]])(
  'a journal with a wrong %s (%j) is refused', async (field, value) => {
    const answer = await (await member()).post('/api/journals').send({ ...JOURNAL, [field]: value });
    expect(answer.status).toBe(400);
    expect(Object.keys(answer.body.fields)).toEqual([field]);
  });

test('deleting a journal deletes its pages', async () => {
  const b = await member();
  const journal = await makeJournal(b);
  const page = await makePage(b, journal.id);
  expect((await b.delete(`/api/journals/${journal.id}`)).status).toBe(204);
  expect((await pool.query('SELECT 1 FROM pages WHERE id = $1', [page.id])).rows).toHaveLength(0);
});

test('a page keeps everything that was put on it', async () => {
  const b = await member();
  const journal = await makeJournal(b);
  const page = await makePage(b, journal.id, { title: 'January', month: 1, type: 'month' });
  const opened = (await b.get(`/api/pages/${page.id}`)).body.page;
  expect(opened).toMatchObject({ id: page.id, journalId: journal.id, type: 'month', title: 'January', month: 1, version: 1, year: 2027, content: content() });
});

test('contents lists the general section first, then months in order', async () => {
  const b = await member();
  const { id } = await makeJournal(b);
  await makePage(b, id, { title: 'March', month: 3 });
  await makePage(b, id, { title: 'January', month: 1 });
  await makePage(b, id, { title: 'Ideas' });
  await makePage(b, id, { title: 'January 2', month: 1 });
  expect(await titles(b, id)).toEqual(['Ideas', 'January', 'January 2', 'March']);
  expect((await contents(b, id)).pages[0].content).toBeUndefined();
});

test('saving raises the version, and an older copy cannot overwrite it', async () => {
  const b = await member();
  const page = await makePage(b, (await makeJournal(b)).id);
  const save = (version, text) => b.put(`/api/pages/${page.id}`).send({ version, title: 'Page', content: content(text) });
  const first = await save(1, 'from the phone');
  expect([first.status, first.body.version]).toEqual([200, 2]);
  const late = await save(1, 'from the laptop');
  expect(late.status).toBe(409);
  expect(late.body.page).toMatchObject({ version: 2, content: content('from the phone') });
  expect((await save(2, 'chosen on purpose')).status).toBe(200);
});

test('two saves at the same moment: one wins, one is told', async () => {
  const b = await member();
  const page = await makePage(b, (await makeJournal(b)).id);
  const save = (text) => b.put(`/api/pages/${page.id}`).send({ version: 1, title: 'Page', content: content(text) });
  expect((await Promise.all([save('a'), save('b')])).map((a) => a.status).sort()).toEqual([200, 409]);
});

test('pages can be renamed, reordered, and moved to another month or journal', async () => {
  const b = await member();
  const one = await makeJournal(b);
  const two = await makeJournal(b);
  const [a, , c] = [await makePage(b, one.id, { title: 'A' }), await makePage(b, one.id, { title: 'B' }), await makePage(b, one.id, { title: 'C' })];
  await b.patch(`/api/pages/${c.id}`).send({ position: 0 });
  expect(await titles(b, one.id)).toEqual(['C', 'A', 'B']);
  const renamed = await b.patch(`/api/pages/${a.id}`).send({ title: 'Apple' });
  expect(renamed.body.page).toMatchObject({ title: 'Apple', version: 2 });
  await b.patch(`/api/pages/${a.id}`).send({ month: 5 });
  expect(await titles(b, one.id)).toEqual(['C', 'B', 'Apple']);
  await makePage(b, two.id, { title: 'Here first', month: 5 });
  await b.patch(`/api/pages/${a.id}`).send({ journalId: two.id });
  expect(await titles(b, two.id)).toEqual(['Here first', 'Apple']);
  expect(await titles(b, one.id)).toEqual(['C', 'B']);
});

test('a copy keeps writing and stickers, sits next to the page, and never repeats goals', async () => {
  const b = await member();
  const { id } = await makeJournal(b);
  const page = await makePage(b, id, { title: 'A' });
  await makePage(b, id, { title: 'B' });
  const copy = (await b.post(`/api/pages/${page.id}/copy`)).body.page;
  expect(await titles(b, id)).toEqual(['A', 'A copy', 'B']);
  const opened = (await b.get(`/api/pages/${copy.id}`)).body.page.content;
  expect(opened.sections[0].content.text).toBe('hello');
  expect(opened.sections[1].content.items).toEqual([]);
  expect(opened.decorations).toEqual(content().decorations);
});

test('a removed page waits in the bin, and can come back or go for good', async () => {
  const b = await member();
  const { id } = await makeJournal(b);
  const page = await makePage(b, id);
  const url = `/api/pages/${page.id}`;
  expect((await b.delete(url)).status).toBe(409); // must be in the bin first
  expect((await b.post(`${url}/remove`)).status).toBe(204);
  expect((await contents(b, id)).pages).toEqual([]);
  expect((await contents(b, id)).bin).toMatchObject([{ id: page.id, daysLeft: 30 }]);
  expect((await b.put(url).send({ version: 1, title: 'x', content: content() })).status).toBe(404);
  expect((await b.get('/api/journals')).body.journals[0].pageCount).toBe(0);
  expect((await b.post(`${url}/restore`)).status).toBe(204);
  expect(await titles(b, id)).toEqual(['Page']);
  await b.post(`${url}/remove`);
  expect((await b.delete(url)).status).toBe(204);
  expect((await contents(b, id)).bin).toEqual([]);
});

test('after 30 days the bin no longer shows a page, and cleaning deletes it', async () => {
  const { tidyUp } = await import('../src/tidyUp.js');
  const b = await member();
  const { id } = await makeJournal(b);
  const [old, recent] = [await makePage(b, id, { title: 'Old' }), await makePage(b, id, { title: 'Recent' })];
  for (const [page, days] of [[old, 31], [recent, 29]]) {
    await pool.query('UPDATE pages SET removed_at = now() - make_interval(days => $2) WHERE id = $1', [page.id, days]);
  }
  expect((await contents(b, id)).bin.map((p) => [p.title, p.daysLeft])).toEqual([['Recent', 1]]);
  expect((await b.post(`/api/pages/${old.id}/restore`)).status).toBe(404);
  await tidyUp(pool, photoStore);
  expect((await pool.query('SELECT title FROM pages WHERE journal_id = $1', [id])).rows).toEqual([{ title: 'Recent' }]);
});

const bad = {
  'no content': null,
  'an unknown version': { ...content(), formatVersion: 2 },
  'an unknown section': { ...content(), sections: [{ ...content().sections[0], type: 'script' }] },
  'a sticker without a place': { ...content(), decorations: [{ ...content().decorations[0], x: 'left' }] },
  'a photo from another website': { ...content(), decorations: [{ ...content().decorations[0], kind: 'photo', content: { text: '', src: 'https://evil.example/a.png' } }] },
  'too many stickers': { ...content(), decorations: Array(501).fill(content().decorations[0]) },
};
test.each(Object.entries(bad))('a page with %s is refused', async (_, wrong) => {
  const b = await member();
  const { id } = await makeJournal(b);
  const page = await makePage(b, id);
  expect((await b.post(`/api/journals/${id}/pages`).send({ type: 'blank', title: 'P', month: null, content: wrong })).status).toBe(400);
  expect((await b.put(`/api/pages/${page.id}`).send({ version: 1, title: 'P', content: wrong })).status).toBe(400);
});

test('a page with photos of several megabytes can be saved', async () => {
  const b = await member();
  const big = content();
  big.decorations.push({ id: 'p', kind: 'photo', asset: 'polaroid', x: 1, y: 1, width: 9, height: 9, angle: 0, content: { text: '', src: `data:image/jpeg;base64,${'A'.repeat(4_000_000)}` } });
  const page = await makePage(b, (await makeJournal(b)).id, { content: big });
  expect(page.version).toBe(1);
});

test('nobody can see or change what belongs to someone else', async () => {
  const owner = await member();
  const stranger = await member();
  const journal = await makeJournal(owner);
  const page = await makePage(owner, journal.id);
  const theirs = await makeJournal(stranger);
  const myPage = await makePage(stranger, theirs.id);
  const j = `/api/journals/${journal.id}`;
  const p = `/api/pages/${page.id}`;
  const tries = (b) => [
    b.get(j), b.patch(j).send({ name: 'Mine' }), b.delete(j),
    b.post(`${j}/pages`).send({ type: 'blank', title: 'P', month: null, content: content() }),
    b.get(p), b.put(p).send({ version: 1, title: 'P', content: content() }), b.patch(p).send({ title: 'Mine' }),
    b.post(`${p}/copy`), b.post(`${p}/remove`), b.post(`${p}/restore`), b.delete(p),
  ];
  for (const answer of await Promise.all(tries(stranger))) expect(answer.status).toBe(404);
  for (const answer of await Promise.all(tries(browser()))) expect(answer.status).toBe(401);
  // Nor can a page be pushed into another person's journal.
  expect((await stranger.patch(`/api/pages/${myPage.id}`).send({ journalId: journal.id })).status).toBe(404);
  expect((await stranger.get('/api/journals')).body.journals.map((x) => x.id)).toEqual([theirs.id]);
  expect((await owner.get(p)).body.page).toMatchObject({ title: 'Page', version: 1 });
});

test('odd addresses are not found, not a crash', async () => {
  const b = await member();
  for (const id of ['abc', '0', '-1', '99999999999999']) {
    expect((await b.get(`/api/journals/${id}`)).status).toBe(404);
    expect((await b.get(`/api/pages/${id}`)).status).toBe(404);
  }
});

test('a page can hold a heat map of a month or a year', async () => {
  const b = await member();
  const { id } = await makeJournal(b);
  const withMap = (map) => ({ type: 'year', title: 'My year', month: null, content: { ...content(), sections: [{ id: 'm', type: 'heatmap', title: 'My year', width: 'full', content: map }] } });
  for (const map of [{ period: 'year', show: 'all' }, { period: 'month', show: 'mood' }, { period: 'month', show: '12' }]) {
    const made = await b.post(`/api/journals/${id}/pages`).send(withMap(map));
    expect(made.status).toBe(201);
    expect(made.body.page.content.sections[0].content).toEqual(map);
  }
  for (const map of [{ period: 'day', show: 'all' }, { period: 'year' }, { period: 'year', show: 12 }, { period: 'year', show: 'x'.repeat(61) }]) {
    expect((await b.post(`/api/journals/${id}/pages`).send(withMap(map))).status).toBe(400);
  }
  expect((await b.post(`/api/journals/${id}/pages`).send({ ...withMap({ period: 'month', show: 'all' }), type: 'progress' })).status).toBe(201);
});
