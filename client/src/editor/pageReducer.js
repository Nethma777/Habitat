import { moveBox } from './geometry.js';

const COPY_OFFSET = 20;

const has = (list, id) => list.some((item) => item.id === id);
const replace = (list, id, changes) =>
  has(list, id) ? list.map((item) => (item.id === id ? { ...item, ...changes } : item)) : list;
const without = (list, id) => (has(list, id) ? list.filter((item) => item.id !== id) : list);

function moveTo(list, id, toIndex) {
  const from = list.findIndex((item) => item.id === id);
  const to = Math.max(0, Math.min(list.length - 1, toIndex));
  if (from === -1 || from === to) return list;
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function pageReducer(page, action) {
  const { sections, decorations } = page;
  const withSections = (next) => (next === sections ? page : { ...page, sections: next });
  const withDecorations = (next) => (next === decorations ? page : { ...page, decorations: next });

  switch (action.type) {
    case 'page/style':
      return { ...page, style: { ...page.style, ...action.changes } };
    case 'section/add':
      return withSections([...sections, action.section]);
    case 'section/update':
      return withSections(replace(sections, action.id, action.changes));
    case 'section/move':
      return withSections(moveTo(sections, action.id, action.toIndex));
    case 'section/remove':
      return withSections(without(sections, action.id));
    case 'decoration/add':
      return withDecorations([...decorations, action.decoration]);
    case 'decoration/update':
      return withDecorations(replace(decorations, action.id, action.changes));
    case 'decoration/copy': {
      const original = decorations.find((item) => item.id === action.id);
      if (!original) return page;
      const shifted = (by) => moveBox(original, by, by, action.pageHeight ?? Infinity);
      const there = shifted(COPY_OFFSET);
      // In the bottom right corner there is no room, so step back instead of hiding the original.
      const box = there.x === original.x || there.y === original.y ? shifted(-COPY_OFFSET) : there;
      return withDecorations([...decorations, { ...box, id: action.newId }]);
    }
    case 'decoration/remove':
      return withDecorations(without(decorations, action.id));
    case 'decoration/order': {
      const index = decorations.findIndex((item) => item.id === action.id);
      if (index === -1) return page;
      return withDecorations(moveTo(decorations, action.id, index + (action.direction === 'forward' ? 1 : -1)));
    }
    default:
      throw new Error(`Unknown page action: ${action.type}`);
  }
}
