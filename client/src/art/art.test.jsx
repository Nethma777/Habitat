import { render } from '@testing-library/react';
import { ART } from './stickers.jsx';

const ofKind = (kind) => Object.values(ART).filter((art) => art.kind === kind);

test('has the promised variety', () => {
  expect(ofKind('sticker').length).toBeGreaterThanOrEqual(60);
  expect(ofKind('tape').length).toBeGreaterThanOrEqual(15);
  expect(new Set(ofKind('piece').map((art) => art.group))).toEqual(new Set(['Paper', 'Paint', 'Lines', 'Words']));
});
test('every item has its own name, a group and a drawing', () => {
  const names = Object.values(ART).map((art) => art.name);
  expect(new Set(names).size).toBe(names.length);
  for (const [id, { Picture, group, width, height }] of Object.entries(ART)) {
    const { container, unmount } = render(<Picture />);
    expect(container.querySelector('svg')?.childElementCount, id).toBeGreaterThan(0);
    expect(container.innerHTML, id).not.toMatch(/NaN|undefined/);
    expect(group, id).toBeTruthy();
    expect(Math.min(width, height), id).toBeGreaterThanOrEqual(24);
    unmount();
  }
});
