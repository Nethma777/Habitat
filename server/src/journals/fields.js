import { isDay } from '../tracking/rules.js';
import { isWriting } from './writing.js';

export const COVERS = ['bouquet', 'ribbon', 'berries', 'meadow', 'cosy', 'sky', 'library', 'retro', 'sea', 'plain'];
// A theme goes by the name of its cover. The rest are colours for the bouquet theme, from older journals.
export const THEMES = [...COVERS, 'bluebell', 'rose', 'forest', 'lavender', 'ocean', 'cocoa', 'berry', 'classic'];
export const PAGE_TYPES = ['cover', 'month', 'habits', 'goals', 'blank', 'progress', 'year', 'diary', 'mood'];

const isText = (value, max) => typeof value === 'string' && value.length <= max;
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
const isName = (value) => isText(value, 80) && value.trim() !== '';
const isId = (value) => Number.isInteger(value) && value > 0 && value < 2 ** 31;
const isList = (value, max, check) => Array.isArray(value) && value.length <= max && value.every(check);

// Keeps only the known fields and collects a message for each wrong one.
// With `all`, a missing field is wrong too. Without it, missing means "leave it as it is".
export function read(rules, body, all) {
  const value = {};
  const fields = {};
  for (const [key, [check, message]] of Object.entries(rules)) {
    const given = body?.[key];
    if (given === undefined && !all) continue;
    if (!check(given)) fields[key] = message;
    else value[key] = typeof given === 'string' ? given.trim() : given;
  }
  return { value, fields };
}

const JOURNAL = {
  name: [isName, 'Give it a name of up to 80 characters.'],
  year: [(v) => Number.isInteger(v) && v >= 1900 && v <= 2200, 'Enter a year, like 2027.'],
  cover: [(v) => COVERS.includes(v), 'Choose a cover.'],
  theme: [(v) => THEMES.includes(v), 'Choose a colour theme.'],
};
export const readNewJournal = (body) => read(JOURNAL, body, true);
export const readJournalChanges = (body) =>
  read({ ...JOURNAL, isArchived: [(v) => typeof v === 'boolean', 'Choose yes or no.'] }, body, false);

const isGoal = (goal) => isObject(goal) && isText(goal.id, 60) && isText(goal.text, 500) && typeof goal.done === 'boolean';
const SECTION_CONTENT = {
  habits: (content) => isList(content.habitIds, 100, (id) => isText(id, 60)),
  goals: (content) => isList(content.items, 200, isGoal),
  // Plain words in older pages, or writing with bold, lists and so on. A question above it is optional.
  writing: ({ text, doc, prompt }) =>
    (doc === undefined ? isText(text, 100_000) : text === undefined && isWriting(doc)) && (prompt === undefined || isText(prompt, 300)),
  heatmap: (content) => ['month', 'year'].includes(content.period) && isText(content.show, 60),
};
const isSection = (s) =>
  isObject(s) && isText(s.id, 60) && isText(s.title, 200) && ['full', 'half'].includes(s.width) &&
  isObject(s.content) && Object.hasOwn(SECTION_CONTENT, s.type) && SECTION_CONTENT[s.type](s.content);

const KINDS = ['sticker', 'tape', 'note', 'label', 'photo', 'piece'];
// The number of a stored photo, or in older pages the picture itself.
// Never a link: another website could use it to spy on the reader.
const isPhoto = (content) => (content.src === undefined ? isId(content.photoId) : isOldPhoto(content));
const isOldPhoto = (content) => content.photoId === undefined && typeof content.src === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(content.src);
const isDecoration = (d) =>
  isObject(d) && isText(d.id, 60) && KINDS.includes(d.kind) && isText(d.asset, 60) && isObject(d.content) &&
  (d.content.text === undefined || isText(d.content.text, 5000)) &&
  ['x', 'y', 'width', 'height', 'angle'].every((key) => Number.isFinite(d[key])) &&
  (d.kind === 'photo' ? isPhoto(d.content) : d.content.src === undefined);

const isContent = (c) =>
  isObject(c) && c.formatVersion === 1 && isObject(c.style) && Object.values(c.style).every((v) => isText(v, 40)) &&
  isList(c.sections, 50, isSection) && isList(c.decorations, 500, isDecoration);

const TITLE = [isName, 'Give the page a name of up to 80 characters.'];
const MONTH = [(v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 12), 'Choose a month or the general section.'];
const CONTENT = [isContent, 'This page could not be read.'];

const DATE = [(v) => typeof v === 'string' && isDay(v), 'Choose a day.'];
export const readDate = (body) => read({ date: DATE }, body, true);

export const readNewPage = (body) => {
  const isDiary = body?.type === 'diary';
  const answer = read({ type: [(v) => PAGE_TYPES.includes(v), 'Choose a page.'], title: TITLE, month: MONTH, content: CONTENT, ...(isDiary && { date: DATE }) }, body, true);
  if (isDiary && answer.value.date && Number(answer.value.date.slice(5, 7)) !== answer.value.month) answer.fields.month = 'A diary page belongs in the month of its day.';
  return answer;
};
export const readPageSave = (body) => read({ version: [isId, 'The version is missing.'], title: TITLE, content: CONTENT }, body, true);
export const readPageChanges = (body) =>
  read({ title: TITLE, month: MONTH, journalId: [isId, 'Choose a journal.'], position: [(v) => Number.isInteger(v) && v >= 0, 'Choose a place.'], date: DATE }, body, false);

export const readId = (text) => (/^\d{1,10}$/.test(text) && isId(Number(text)) ? Number(text) : null);
