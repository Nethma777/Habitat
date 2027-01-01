import { pageReducer } from './pageReducer.js';
import { createStarterPage } from './page.js';

const sticker = (id) => ({ id, kind: 'sticker', asset: 'flower-blue', x: 10, y: 10, width: 50, height: 50, angle: 0, content: {} });
const writing = (id) => ({ id, type: 'writing', title: id, width: 'half', content: { text: '' } });
const page = {
  formatVersion: 1, title: 'June', style: { paper: 'dotted', paperColor: '#FBFAFC' },
  sections: [writing('a'), writing('b'), writing('c')],
  decorations: [sticker('s1'), sticker('s2')],
};

test('moves a section', () => {
  const next = pageReducer(page, { type: 'section/move', id: 'c', toIndex: 0 });
  expect(next.sections.map((s) => s.id)).toEqual(['c', 'a', 'b']);
  expect(page.sections.map((s) => s.id)).toEqual(['a', 'b', 'c']);
});
test('adds, updates and removes a section', () => {
  const added = pageReducer(page, { type: 'section/add', section: writing('d') });
  expect(added.sections.at(-1).id).toBe('d');
  const renamed = pageReducer(added, { type: 'section/update', id: 'd', changes: { title: 'Ideas' } });
  expect(renamed.sections.at(-1)).toMatchObject({ id: 'd', title: 'Ideas', width: 'half' });
  expect(pageReducer(renamed, { type: 'section/remove', id: 'd' }).sections).toEqual(page.sections);
});
test('changes paper without touching its contents', () => {
  const next = pageReducer(page, { type: 'page/style', changes: { paper: 'grid' } });
  expect(next.style).toEqual({ paper: 'grid', paperColor: '#FBFAFC' });
  expect(next.decorations).toEqual(page.decorations);
});
test('adds, updates and removes a decoration', () => {
  const added = pageReducer(page, { type: 'decoration/add', decoration: sticker('s3') });
  const turned = pageReducer(added, { type: 'decoration/update', id: 's3', changes: { angle: 45 } });
  expect(turned.decorations.at(-1)).toMatchObject({ id: 's3', angle: 45, x: 10 });
  expect(pageReducer(turned, { type: 'decoration/remove', id: 's3' }).decorations).toEqual(page.decorations);
});
test('copies a decoration slightly away, on top', () => {
  const next = pageReducer(page, { type: 'decoration/copy', id: 's1', newId: 's3' });
  expect(next.decorations.at(-1)).toMatchObject({ id: 's3', x: 30, y: 30 });
});
test('brings a decoration forward and stops at the top', () => {
  const forward = { type: 'decoration/order', id: 's1', direction: 'forward' };
  const once = pageReducer(page, forward);
  expect(once.decorations.map((d) => d.id)).toEqual(['s2', 's1']);
  expect(pageReducer(once, forward).decorations.map((d) => d.id)).toEqual(['s2', 's1']);
});
test('an unknown id changes nothing', () => {
  for (const type of ['decoration/remove', 'decoration/update', 'decoration/copy', 'decoration/order', 'section/move', 'section/remove', 'section/update']) {
    expect(pageReducer(page, { type, id: 'zz', changes: {}, toIndex: 0, direction: 'back' })).toBe(page);
  }
});
test('the starter page has the approved sections and some decoration', () => {
  const starter = createStarterPage('June');
  expect(starter.sections.map((s) => [s.type, s.width])).toEqual([['habits', 'full'], ['goals', 'half'], ['writing', 'half']]);
  expect(starter.sections[1].content.items.map((i) => i.text)).toEqual(['Exercise 15 days', 'Finish one book', 'Call grandma', 'Learn a new song']);
  expect(starter.decorations).toHaveLength(5);
});
test('many copies all stay on the page', () => {
  let next = page;
  for (let i = 0; i < 60; i++) next = pageReducer(next, { type: 'decoration/copy', id: next.decorations.at(-1).id, newId: `c${i}`, pageHeight: 1130 });
  for (const d of next.decorations) {
    expect(d.x + d.width / 2).toBeLessThanOrEqual(800);
    expect(d.y + d.height / 2).toBeLessThanOrEqual(1130);
  }
  const [a, b] = next.decorations.slice(-2);
  expect([a.x, a.y]).not.toEqual([b.x, b.y]);
});
