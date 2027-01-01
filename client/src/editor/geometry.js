import { PAGE_WIDTH } from './page.js';

const MIN_WIDTH = 24;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const centreOf = (box) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });

export function toPagePoint(clientX, clientY, pageRect, scale) {
  return { x: (clientX - pageRect.left) / scale, y: (clientY - pageRect.top) / scale };
}

// The centre must stay on the page, so there is always something to grab.
export function moveBox(box, dx, dy, pageHeight) {
  return {
    ...box,
    x: clamp(box.x + dx, -box.width / 2, PAGE_WIDTH - box.width / 2),
    y: clamp(box.y + dy, -box.height / 2, pageHeight - box.height / 2),
  };
}

export function setWidth(box, wanted) {
  const width = clamp(wanted, MIN_WIDTH, PAGE_WIDTH);
  const height = (box.height * width) / box.width;
  const centre = centreOf(box);
  return { ...box, x: centre.x - width / 2, y: centre.y - height / 2, width, height };
}

// Distance from the centre does not depend on the angle, so turned boxes resize the same way.
export function resizeBox(box, pointer) {
  const centre = centreOf(box);
  const distance = Math.hypot(pointer.x - centre.x, pointer.y - centre.y);
  return setWidth(box, (box.width * distance) / Math.hypot(box.width / 2, box.height / 2));
}

export function rotateBox(box, pointer) {
  const centre = centreOf(box);
  const degrees = (Math.atan2(pointer.y - centre.y, pointer.x - centre.x) * 180) / Math.PI + 90;
  return { ...box, angle: (Math.round(degrees) + 360) % 360 };
}
