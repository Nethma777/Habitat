import { photoProblem, photoUrl, spaceWords } from './photos.js';

test('explains why a file cannot be used', () => {
  expect(photoProblem({ type: 'image/jpeg', size: 5e6 })).toBeNull();
  expect(photoProblem({ type: '', name: 'IMG_1.HEIC', size: 5e6 })).toBeNull();
  expect(photoProblem({ type: 'image/jpeg', size: 11 * 1024 * 1024 })).toBe('This photo is over 10 MB. Choose a smaller one.');
  expect(photoProblem({ type: 'application/pdf', name: 'a.pdf', size: 10 })).toBe('This is not a photo. Choose a JPG, PNG, WebP or HEIC picture.');
});
test('shows stored photos, and the ones kept inside older pages', () => {
  expect(photoUrl({ photoId: 12, text: '' })).toBe('/api/photos/12');
  expect(photoUrl({ src: 'data:image/jpeg;base64,AA==', text: '' })).toBe('data:image/jpeg;base64,AA==');
});
test('says how much space is used, and warns before it is full', () => {
  const MB = 1024 * 1024;
  expect(spaceWords({ used: 12.2 * MB, limit: 500 * MB })).toEqual({ words: '13 of 500 MB used', isNearlyFull: false });
  expect(spaceWords({ used: 400 * MB, limit: 500 * MB }).isNearlyFull).toBe(true);
});
