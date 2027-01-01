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
