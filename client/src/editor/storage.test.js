import { isPage, load, save } from './storage.js';
import { createStarterPage } from './page.js';

afterEach(() => { vi.restoreAllMocks(); localStorage.clear(); });

test('brings back what was saved', () => {
  const page = createStarterPage('June');
  expect(save('k', page)).toBe(true);
  expect(load('k', isPage)).toEqual(page);
});
test('nothing saved yet is simply nothing', () => {
  expect(load('k', isPage)).toBeNull();
  expect(localStorage.getItem('k:damaged')).toBeNull();
});
test('keeps damaged data and starts fresh', () => {
  localStorage.setItem('k', '{broken');
  expect(load('k', isPage)).toBeNull();
  expect(localStorage.getItem('k:damaged')).toBe('{broken');
});
test('rejects an unknown page format', () => {
  localStorage.setItem('k', JSON.stringify({ formatVersion: 99 }));
  expect(load('k', isPage)).toBeNull();
  for (const wrong of [null, [], { ...createStarterPage('June'), sections: [{ type: 'mystery' }] }, { ...createStarterPage('June'), decorations: [null] }]) {
    expect(isPage(wrong)).toBe(false);
  }
});
test('reports full storage without crashing', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('QuotaExceededError'); });
  expect(save('k', {})).toBe(false);
});
test('blocked storage does not stop the app', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('SecurityError'); });
  expect(load('k', isPage)).toBeNull();
});
test('accepts photos made by the app, and nothing that points elsewhere', () => {
  const withPhoto = (src) => ({ ...createStarterPage('June'), decorations: [{ id: 'p', kind: 'photo', asset: 'polaroid', x: 0, y: 0, width: 200, height: 220, angle: 0, content: { src, text: '' } }] });
  expect(isPage(withPhoto('data:image/jpeg;base64,AA=='))).toBe(true);
  expect(isPage(withPhoto('https://example.com/track.jpg'))).toBe(false);
  expect(isPage(withPhoto(undefined))).toBe(false);
  const stored = withPhoto(undefined);
  stored.decorations[0].content = { photoId: 12, text: '' };
  expect(isPage(stored)).toBe(true);
});
test('accepts plain writing from older pages, and writing with bold and lists', () => {
  const withWriting = (content) => ({ ...createStarterPage('June'), sections: [{ id: 'w', type: 'writing', title: 'Notes', width: 'full', content }] });
  expect(isPage(withWriting({ text: 'hi' }))).toBe(true);
  expect(isPage(withWriting({ doc: { type: 'doc', content: [{ type: 'paragraph' }] }, prompt: 'Why?' }))).toBe(true);
  expect(isPage(withWriting({}))).toBe(false);
  expect(isPage(withWriting({ doc: 'x' }))).toBe(false);
});
