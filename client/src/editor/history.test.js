import { createHistory, commit, undo, redo } from './history.js';

test('undoes and redoes 50 edits', () => {
  let h = createHistory(0);
  for (let i = 1; i <= 50; i++) h = commit(h, i);
  for (let i = 0; i < 50; i++) h = undo(h);
  expect(h.present).toBe(0);
  expect(undo(h)).toBe(h);
  for (let i = 0; i < 50; i++) h = redo(h);
  expect(h.present).toBe(50);
  expect(redo(h)).toBe(h);
});
test('a new edit after undo clears redo', () => {
  const h = commit(undo(commit(createHistory(0), 1)), 2);
  expect(h.future).toEqual([]);
});
test('keeps the latest 100 steps', () => {
  let h = createHistory(0);
  for (let i = 1; i <= 130; i++) h = commit(h, i);
  expect(h.past).toHaveLength(100);
});
test('a change that changes nothing is not a step', () => {
  const h = createHistory(0);
  expect(commit(h, 0)).toBe(h);
});
