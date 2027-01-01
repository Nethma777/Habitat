import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../accounts/api.js';
import { load, save } from '../editor/storage.js';
import { addDays, daysBetween, switchDay } from './tracking.js';

const RETRY = 5000;
const DAYS_BACK = 31;
const EXTRA = 62; // loaded as well, so turning back a few days or looking at last month needs no wait
const MOST = 400; // the server gives this many days at once

// Changes the server does not have yet, by "entry:habit:day" or "mood:day". They also stay on this device.
const waitingKey = (userId) => `habitat:waiting:${userId}`;
const isWaiting = (value) =>
  typeof value === 'object' && value !== null && Object.values(value).every((c) => typeof c?.day === 'string' && ['entry', 'mood'].includes(c.kind));
const nameOf = ({ kind, habitId, day }) => (kind === 'mood' ? `mood:${day}` : `entry:${habitId}:${day}`);
const pathOf = ({ kind, habitId, day }) => (kind === 'mood' ? `/moods/${day}` : `/habits/${habitId}/entries/${day}`);

const withDay = (days, day, value) => {
  const next = { ...days };
  if (value) next[day] = value;
  else delete next[day];
  return next;
};
const apply = (data, { kind, habitId, day, value }) =>
  kind === 'mood'
    ? { ...data, moods: withDay(data.moods, day, value) }
    : {
        ...data,
        // A day filled in before a habit began means it began then. The server does the same.
        habits: value ? data.habits.map((habit) => (habit.id === habitId && habit.startDate > day ? { ...habit, startDate: day } : habit)) : data.habits,
        entries: { ...data.entries, [habitId]: withDay(data.entries[habitId], day, value) },
      };
const putGoals = (goals, changed) => [...goals.filter((goal) => !changed.some((c) => c.id === goal.id)), ...changed].sort((a, b) => a.id - b.id);

// Puts a fresh answer for some days over what was known about them.
function merge(known, { from, to }, answer) {
  const old = known ?? { entries: {}, moods: {}, goals: [], spans: [] };
  const outside = (days = {}) => Object.fromEntries(Object.entries(days).filter(([day]) => day < from || day > to));
  return {
    habits: answer.habits,
    entries: Object.fromEntries(answer.habits.map(({ id }) => [id, { ...outside(old.entries[id]), ...answer.entries[id] }])),
    moods: { ...outside(old.moods), ...answer.moods },
    goals: putGoals(old.goals.filter((goal) => goal.end < from || goal.start > to), answer.goals),
    spans: [...old.spans.filter((span) => span.from !== from || span.to !== to), { from, to, previous: Object.fromEntries(answer.habits.map((h) => [h.id, h.previous])) }],
  };
}

// Habits, entries, moods and goals of one person. Logging shows at once and is sent afterwards.
export function useTracking(userId, today) {
  const [data, setData] = useState(null); // what the server has
  const [loadProblem, setLoadProblem] = useState(null);
  const [waiting, setWaiting] = useState(() => load(waitingKey(userId), isWaiting) ?? {});
  const [isOffline, setIsOffline] = useState(false);
  const [problem, setProblem] = useState(null);
  const queue = useRef(waiting);
  const sending = useRef(false);
  const wanted = useRef([]); // the spans of days asked for
  const changes = useRef(0); // grows with every change the server accepts

  const keep = useCallback((next) => {
    queue.current = next;
    setWaiting(next);
    save(waitingKey(userId), next);
  }, [userId]);

  const fetchDays = useCallback(async (span) => {
    for (;;) {
      const before = changes.current;
      try {
        const answer = await api('GET', `/days?from=${span.from}&to=${span.to}`);
        if (before !== changes.current) continue; // something was saved meanwhile, so this answer may be old
        setData((known) => merge(known, span, answer));
        setLoadProblem(null);
      } catch (error) {
        setLoadProblem(error.message);
      }
      return;
    }
  }, []);
  const reload = useCallback(() => Promise.all(wanted.current.map(fetchDays)), [fetchDays]);
  const need = useCallback((from, to) => {
    if (wanted.current.some((span) => span.from <= from && span.to >= to)) return undefined;
    const span = { from: addDays(from, -Math.max(0, Math.min(EXTRA, MOST - daysBetween(from, to)))), to };
    wanted.current = [...wanted.current, span];
    return fetchDays(span);
  }, [fetchDays]);

  const send = useCallback(async () => {
    if (sending.current) return;
    sending.current = true;
    for (let change; (change = Object.values(queue.current)[0]); ) {
      const name = nameOf(change);
      const settle = () => {
        if (queue.current[name] !== change) return; // changed again meanwhile, so the newer one goes next
        const { [name]: gone, ...rest } = queue.current;
        keep(rest);
      };
      try {
        const answer = await (change.value ? api('PUT', pathOf(change), change.value) : api('DELETE', pathOf(change)));
        changes.current += 1;
        setData((known) => known && { ...apply(known, change), goals: putGoals(known.goals, answer?.goals ?? []) });
        setIsOffline(false);
        settle();
      } catch (error) {
        // Without internet, logged out or locked, it waits. Nothing that was logged is lost.
        if (!error.status || error.status >= 500 || [401, 423, 429].includes(error.status)) {
          setIsOffline(true);
          break;
        }
        settle();
        setProblem(error.message);
      }
    }
    sending.current = false;
  }, [keep]);

  useEffect(() => { need(addDays(today, -DAYS_BACK), today); }, [need, today]);
  useEffect(() => {
    send();
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return;
      send();
      reload();
    };
    window.addEventListener('online', send);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', send);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [send, reload]);
  const count = Object.keys(waiting).length;
  useEffect(() => {
    if (!isOffline || !count) return undefined;
    const timer = setInterval(send, RETRY);
    return () => clearInterval(timer);
  }, [isOffline, count, send]);

  const shown = useMemo(() => data && Object.values(waiting).reduce(apply, data), [data, waiting]);

  const change = (next) => {
    if (next.day > today) return;
    setProblem(null);
    const { [nameOf(next)]: gone, ...rest } = queue.current;
    keep({ ...rest, [nameOf(next)]: next });
    send();
  };
  const entryOf = (habit, day) => shown.entries[habit.id]?.[day];
  // These need the internet, and throw an error with a message when they fail.
  const ask = async (method, path, body) => {
    const answer = await api(method, path, body);
    changes.current += 1;
    return answer;
  };
  const putGoal = ({ goal }) => setData((known) => ({ ...known, goals: putGoals(known.goals, [goal]) }));

  return {
    ready: Boolean(shown),
    loadProblem,
    reload,
    need,
    // Whether these days have arrived, so a day that is still loading is not shown as empty.
    covers: (from, to) => Boolean(shown?.spans.some((span) => span.from <= from && span.to >= to)),
    habits: shown?.habits ?? [],
    entries: shown?.entries ?? {},
    moods: shown?.moods ?? {},
    goals: shown?.goals ?? [],
    status: !count ? 'Saved' : isOffline ? 'Not saved yet' : 'Saving',
    problem,
    clearProblem: () => setProblem(null),

    log: (habit, day, value, note = entryOf(habit, day)?.note ?? '') =>
      change({ kind: 'entry', habitId: habit.id, day, value: value === null ? null : { value, note } }),
    tick: (habit, day) => change({ kind: 'entry', habitId: habit.id, day, value: switchDay(entryOf(habit, day)) }),
    setMood: (day, mood, note = shown.moods[day]?.note ?? '') => change({ kind: 'mood', day, value: mood && { mood, note } }),
    // The number logged most recently before a day, or null.
    lastBefore: (habit, day) => {
      const span = shown.spans.find(({ from, to }) => from <= day && to >= day);
      const days = Object.keys(shown.entries[habit.id] ?? {}).filter((d) => d < day && d >= (span?.from ?? '')).sort();
      return days.length ? shown.entries[habit.id][days.at(-1)].value : span?.previous[habit.id] ?? null;
    },

    addHabit: async (details) => { await ask('POST', '/habits', details); await reload(); },
    changeHabit: async (id, details) => { await ask('PATCH', `/habits/${id}`, details); await reload(); },
    removeHabit: async (id) => { await ask('DELETE', `/habits/${id}`); await reload(); },
    addGoal: async (details) => putGoal(await ask('POST', '/goals', details)),
    changeGoal: async (id, details) => putGoal(await ask('PATCH', `/goals/${id}`, details)),
    removeGoal: async (id) => {
      await ask('DELETE', `/goals/${id}`);
      setData((known) => ({ ...known, goals: known.goals.filter((goal) => goal.id !== id) }));
    },
    carryGoal: async (goal) => {
      putGoal(await ask('POST', `/goals/${goal.id}/carry`));
      putGoal({ goal: { ...goal, isCarried: true } });
    },
  };
}
