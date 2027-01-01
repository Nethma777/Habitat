import { moveBox, resizeBox, rotateBox, toPagePoint } from './geometry.js';

const box = { x: 100, y: 100, width: 100, height: 50, angle: 0 };
test('turns screen points into page points', () => {
  expect(toPagePoint(210, 120, { left: 10, top: 20 }, 0.5)).toEqual({ x: 400, y: 200 });
});
test('a sticker dragged off the page stays reachable', () => {
  expect(moveBox(box, -1000, 5000, 1130)).toMatchObject({ x: -50, y: 1105 });
});
test('resizes around the centre', () => {
  expect(resizeBox(box, { x: 250, y: 175 })).toMatchObject({ x: 50, y: 75, width: 200, height: 100 });
});
test('never gets too small to grab or wider than the page', () => {
  expect(resizeBox(box, { x: 150, y: 125 }).width).toBe(24);
  expect(resizeBox(box, { x: 9000, y: 9000 }).width).toBe(800);
});
test('turns to follow the pointer', () => {
  expect(rotateBox(box, { x: 300, y: 125 }).angle).toBe(90);
  expect(rotateBox(box, { x: 150, y: 0 }).angle).toBe(0);
  expect(rotateBox(box, { x: 0, y: 125 }).angle).toBe(270);
});
