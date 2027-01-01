import { fitInside, photoProblem } from './photos.js';

test('shrinks large photos and keeps their shape', () => {
  expect(fitInside(4000, 3000, 900)).toEqual({ width: 900, height: 675 });
  expect(fitInside(3000, 4000, 900)).toEqual({ width: 675, height: 900 });
  expect(fitInside(200, 100, 900)).toEqual({ width: 200, height: 100 });
});
test('explains why a file cannot be used', () => {
  expect(photoProblem({ type: 'image/jpeg', size: 5e6 })).toBeNull();
  expect(photoProblem({ type: 'image/jpeg', size: 11 * 1024 * 1024 })).toBe('This photo is over 10 MB. Choose a smaller one.');
  expect(photoProblem({ type: 'application/pdf', size: 10 })).toBe('This is not a photo. Choose a JPG, PNG or WebP picture.');
});
