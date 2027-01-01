import { api } from '../accounts/api.js';
import { toServer } from '../editor/usePageSave.js';
import { PAGE_TYPES, titleFor } from './templates.js';
import { go } from './useRoute.js';

// The day of a new diary page put in a month: today if it is this month, or else the first of it.
export function dayIn(journal, month, today) {
  if (!month) return today;
  const start = `${journal.year}-${String(month).padStart(2, '0')}`;
  return today.startsWith(start) ? today : `${start}-01`;
}

// Makes a page in a journal and opens it. A diary page always stands in the month of its day.
export async function addPage({ journal, type, month, day, title = titleFor(type, month, journal) }) {
  const isDiary = type === 'diary';
  const content = toServer(PAGE_TYPES[type].create({ journal, title, day }));
  const place = isDiary ? { month: Number(day.slice(5, 7)), date: day } : { month };
  const { page } = await api('POST', `/journals/${journal.id}/pages`, { type, ...place, ...content });
  go(`/page/${page.id}`);
}
