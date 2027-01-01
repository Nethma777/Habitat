const text = (value) => (typeof value === 'string' ? value : '');
export const readEmail = (value) => text(value).trim().toLowerCase();
export const readPassword = text;

const isEmail = (email) => email.length <= 254 && /^[^\s@<>,;:"]+@[^\s@<>,;:"]+\.[^\s@<>,;:"]+$/.test(email);

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

export function passwordProblem(password) {
  if (password.length < 10) return 'Use at least 10 characters.';
  if (password.length > 200) return 'Use 200 characters or fewer.';
  return null;
}

export function nameProblem(name) {
  if (!name) return 'Tell us what to call you.';
  if (name.length > 80) return 'Use 80 characters or fewer.';
  return null;
}

function isTimeZone(value) {
  if (typeof value !== 'string' || !/^[A-Za-z]/.test(value)) return false;
  try {
    return Boolean(new Intl.DateTimeFormat('en', { timeZone: value }));
  } catch {
    return false;
  }
}

const SETTINGS = {
  name: (value) => nameProblem(text(value).trim()),
  timeZone: (value) => (isTimeZone(value) ? null : 'Choose a time zone from the list.'),
  weekStart: (value) => (['monday', 'sunday'].includes(value) ? null : 'Choose Monday or Sunday.'),
  textSize: (value) => (['normal', 'large', 'larger'].includes(value) ? null : 'Choose a text size from the list.'),
  reducedMotion: (value) => (typeof value === 'boolean' ? null : 'Choose on or off.'),
  recapsSeen: (value) => (typeof value === 'string' && isDate(value) ? null : 'That day does not exist.'),
};

export function readSettings(body) {
  const fields = {};
  const value = {};
  for (const [key, given] of Object.entries(body ?? {})) {
    const problem = Object.hasOwn(SETTINGS, key) ? SETTINGS[key](given) : 'This cannot be changed here.';
    if (problem) fields[key] = problem;
    else value[key] = key === 'name' ? given.trim() : given;
  }
  return { value, fields };
}

export function readSignup(body) {
  const value = {
    name: text(body?.name).trim(),
    email: readEmail(body?.email),
    password: readPassword(body?.password),
    birthDate: text(body?.birthDate),
    timeZone: isTimeZone(body?.timeZone) ? body.timeZone : 'UTC',
  };
  const today = new Date().toISOString().slice(0, 10);
  const problems = {
    name: nameProblem(value.name),
    email: isEmail(value.email) ? null : 'Enter an email address, like maya@example.com.',
    password: passwordProblem(value.password),
    birthDate: isDate(value.birthDate) && value.birthDate <= today && value.birthDate >= '1900-01-01' ? null : 'Enter your date of birth.',
  };
  return { value, fields: Object.fromEntries(Object.entries(problems).filter(([, problem]) => problem)) };
}

export function isOldEnough(birthDate, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  return birthDate <= `${Number(today.slice(0, 4)) - 13}${today.slice(4)}`;
}
