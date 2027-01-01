// Turns a person's journal into plain web pages that open in any browser, without Habitat.
// Every word a person wrote goes through `safe`, so it is shown as words and never run as code.
const safe = (value) => String(value ?? '').replace(/[&<>"']/g, (letter) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[letter]);

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dayWords = (day) => `${Number(day.slice(8))} ${MONTHS[Number(day.slice(5, 7)) - 1]} ${day.slice(0, 4)}`;
const list = (items) => (items.length ? `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>` : '');

const STYLE = 'body{max-width:42rem;margin:2rem auto;padding:0 1rem;font:18px/1.6 Georgia,serif;color:#474767;background:#fbfafc}h1,h2,h3{color:#5c66a6;line-height:1.25}img{max-width:100%;border-radius:8px}figure{margin:1.5rem 0}blockquote{margin:1rem 0;padding:.6rem 1rem;background:#f8eab8;white-space:pre-wrap}.question{font-style:italic}td,th{padding:.2rem 1rem .2rem 0;text-align:left;vertical-align:top}.text{white-space:pre-wrap}a{color:#4b558f}';
const sheet = (title, body) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${safe(title)}</title><style>${STYLE}</style></head>
<body>
${body}
</body></html>
`;

const TAGS = { paragraph: 'p', heading: 'h3', bulletList: 'ul', orderedList: 'ol', listItem: 'li' };
function writing(part) {
  if (part.type === 'text') return (part.marks ?? []).reduce((words, { type }) => (type === 'bold' ? `<strong>${words}</strong>` : `<em>${words}</em>`), safe(part.text));
  if (part.type === 'hardBreak') return '<br>';
  const inside = (part.content ?? []).map(writing).join('');
  return TAGS[part.type] ? `<${TAGS[part.type]}>${inside}</${TAGS[part.type]}>` : inside;
}

const SECTIONS = {
  writing: ({ prompt, doc, text }) => `${prompt ? `<p class="question">${safe(prompt)}</p>` : ''}${doc ? writing(doc) : `<p class="text">${safe(text)}</p>`}`,
  goals: ({ items }) => list(items.map((item) => `${item.done ? '☑' : '☐'} ${safe(item.text)}`)),
};
const elsewhere = () => '<p><a href="../tracking.html">See your habits, moods and goals</a></p>';

const OWN_PICTURE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
function decoration({ kind, content }) {
  if (kind === 'photo') {
    const src = content.photoId ? `../photos/${Number(content.photoId)}.webp` : OWN_PICTURE.test(content.src) ? content.src : '';
    return `<figure><img src="${src}" alt="${safe(content.text)}">${content.text ? `<figcaption>${safe(content.text)}</figcaption>` : ''}</figure>`;
  }
  return content.text ? `<blockquote>${safe(content.text)}</blockquote>` : '';
}

export function pageHtml(page) {
  const sections = page.content.sections.map(({ type, title, content }) => `<h2>${safe(title)}</h2>\n${(SECTIONS[type] ?? elsewhere)(content)}`);
  return sheet(page.title, [
    '<p><a href="../index.html">All pages</a></p>',
    `<h1>${safe(page.title)}</h1>`,
    page.date ? `<p>${dayWords(page.date)}</p>` : '',
    ...sections,
    ...page.content.decorations.map(decoration),
  ].filter(Boolean).join('\n'));
}

export function indexHtml(name, journals, pages) {
  const link = (page) => `<a href="pages/${page.id}.html">${safe(page.title)}</a>${page.date ? ` (${dayWords(page.date)})` : page.month ? ` (${MONTHS[page.month - 1]})` : ''}${page.removedAt ? ' (in the bin)' : ''}`;
  const parts = journals.map((journal) => `<h2>${safe(journal.name)}</h2>\n${list(pages.filter((page) => page.journalId === journal.id).map(link)) || '<p>No pages.</p>'}`);
  return sheet('My Habitat journals', `<h1>The journals of ${safe(name)}</h1>\n<p><a href="tracking.html">Habits, moods and goals</a></p>\n${parts.join('\n')}`);
}

export function trackingHtml({ habits, entries, moods, goals }) {
  const table = (rows) => `<table>${rows.map((cells) => `<tr>${cells.map((cell) => `<td>${safe(cell)}</td>`).join('')}</tr>`).join('')}</table>`;
  const amount = (habit, value) => (habit.type === 'check' ? (value ? 'Done' : 'Not done') : `${value} ${habit.unit ?? ''}`);
  return sheet('Habits, moods and goals', [
    '<p><a href="index.html">All pages</a></p>\n<h1>Habits, moods and goals</h1>\n<h2>Goals</h2>',
    list(goals.map((goal) => `${safe(goal.title)} (${dayWords(goal.startDate)} to ${dayWords(goal.endDate)}${goal.completedAt ? ', done' : ''}${goal.targetDays ? `, ${goal.targetDays} days` : ''})`)) || '<p>None.</p>',
    '<h2>Moods</h2>',
    moods.length ? table(moods.map((mood) => [dayWords(mood.day), mood.mood, mood.note])) : '<p>None.</p>',
    ...habits.map((habit) => `<h2>${safe(habit.name)}</h2>\n${table(entries.filter((entry) => entry.habitId === habit.id).map((entry) => [dayWords(entry.day), amount(habit, entry.value), entry.note]))}`),
  ].join('\n'));
}
