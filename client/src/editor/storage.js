import { ART } from '../art/stickers.jsx';

const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value) => typeof value === 'string';

const CONTENT = {
  habits: (content) => Array.isArray(content.habitIds),
  goals: (content) => Array.isArray(content.items) && content.items.every((i) => isObject(i) && isText(i.text)),
  writing: (content) => isText(content.text),
};
const isSection = (s) => isObject(s) && isText(s.id) && isText(s.title) && isObject(s.content) && Boolean(CONTENT[s.type]?.(s.content));

const WORDS = ['note', 'label'];
const isPhoto = ({ src, text }) => isText(text) && isText(src) && src.startsWith('data:image/');

const isDecoration = (d) =>
  isObject(d) && isText(d.id) && isObject(d.content) &&
  ['x', 'y', 'width', 'height', 'angle'].every((key) => Number.isFinite(d[key])) &&
  (WORDS.includes(d.kind) ? isText(d.content.text) : d.kind === 'photo' ? isPhoto(d.content) : Object.hasOwn(ART, d.asset));

export const isPage = (value) =>
  isObject(value) && value.formatVersion === 1 && isText(value.title) && isObject(value.style) &&
  Array.isArray(value.sections) && value.sections.every(isSection) &&
  Array.isArray(value.decorations) && value.decorations.every(isDecoration);

export const isTracking = (value) =>
  isObject(value) && isObject(value.entries) && Object.values(value.entries).every(isObject) &&
  Array.isArray(value.habits) && value.habits.every((h) => isObject(h) && isText(h.id) && isText(h.name));

export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false; // full or blocked
  }
}

// Returns the saved value, or null. Anything unusable is set aside, not thrown away.
export function load(key, isValid) {
  let text;
  try {
    text = localStorage.getItem(key);
    if (text === null) return null;
    const value = JSON.parse(text);
    if (isValid(value)) return value;
  } catch {
    if (text == null) return null;
  }
  try {
    localStorage.setItem(`${key}:damaged`, text);
  } catch {
    // No room for the copy. The original stays until the next save.
  }
  return null;
}
