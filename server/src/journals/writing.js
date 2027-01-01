// What a piece of writing may contain. Writing is stored as a tree of known parts, never as web page code,
// so nothing harmful can hide in it. Anything not named here is refused.
const MOST_CHARACTERS = 100_000; // the editor stops at 50,000. Older plain writing may be longer.
const MOST_PARTS = 20_000;
const DEEPEST = 24;

const INLINE = ['text', 'hardBreak'];
const LISTS = ['bulletList', 'orderedList'];
const INSIDE = {
  doc: ['paragraph', 'heading', ...LISTS],
  paragraph: INLINE,
  heading: INLINE,
  bulletList: ['listItem'],
  orderedList: ['listItem'],
  listItem: ['paragraph', ...LISTS],
};
const CAN_BE_EMPTY = ['paragraph', 'heading'];
const DETAILS = {
  heading: (attrs) => [3, 4].includes(attrs?.level) && Object.keys(attrs).length === 1,
  orderedList: (attrs) => attrs === undefined || (Number.isInteger(attrs?.start) && attrs.start >= 0 && (attrs.type ?? null) === null && Object.keys(attrs).every((key) => ['start', 'type'].includes(key))),
};
const hasOnly = (part, keys) => typeof part === 'object' && part !== null && !Array.isArray(part) && Object.keys(part).every((key) => keys.includes(key));
const isMark = (mark) => hasOnly(mark, ['type']) && ['bold', 'italic'].includes(mark.type);
const areMarks = (marks) => marks === undefined || (Array.isArray(marks) && marks.length <= 2 && marks.every(isMark));

export function isWriting(doc) {
  let characters = 0;
  let parts = 0;
  const isRight = (part, allowed, depth) => {
    parts += 1;
    if (parts > MOST_PARTS || depth > DEEPEST || !allowed.includes(part?.type)) return false;
    if (part.type === 'text') {
      if (typeof part.text !== 'string' || part.text === '') return false;
      characters += part.text.length;
      return characters <= MOST_CHARACTERS && hasOnly(part, ['type', 'text', 'marks']) && areMarks(part.marks);
    }
    if (part.type === 'hardBreak') return hasOnly(part, ['type', 'marks']) && areMarks(part.marks);
    if (!hasOnly(part, ['type', 'attrs', 'content'])) return false;
    if (DETAILS[part.type] ? !DETAILS[part.type](part.attrs) : part.attrs !== undefined) return false;
    if (part.content === undefined) return CAN_BE_EMPTY.includes(part.type);
    return Array.isArray(part.content) && part.content.length > 0 && part.content.every((child) => isRight(child, INSIDE[part.type], depth + 1));
  };
  return isRight(doc, ['doc'], 0);
}
