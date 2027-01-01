import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { api } from '../accounts/api.js';
import { flushDrafts, hasDrafts } from '../sections/drafts.js';
import { isPage, load, save } from './storage.js';

const DELAY = 1000;
const RETRY = 5000;
const NO_USE_REPEATING = [400, 404, 413];
const OFFLINE = 'Habitat cannot be reached. Your changes are kept on this device and will be saved when the connection returns.';

// The server keeps the title beside the rest of the page, so lists can show it quickly.
export const toServer = ({ title, ...content }) => ({ title, content });
export const fromServer = ({ id, version, title, content }) => ({ id, version, page: { ...content, title } });

// Compares what is inside, because the database may return the parts in another order.
export function same(a, b) {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b || Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && same(a[key], b[key]));
}

// A safety copy on this device of work the server does not have yet.
const keyOf = (userId, id) => `habitat:draft:${userId}:${id}`;
const isDraft = (value) => Number.isInteger(value?.version) && isPage(value.page);
function dropDraft(userId, id) {
  try {
    localStorage.removeItem(keyOf(userId, id));
  } catch {
    // Storage is blocked, so there was no copy.
  }
}

// Decides what to open: the saved page, or work left from last time.
export function startFrom(userId, saved) {
  const draft = load(keyOf(userId, saved.id), isDraft);
  const opened = { page: saved.page, stored: saved.page, version: saved.version, other: null };
  if (!draft) return opened;
  if (same(draft.page, saved.page)) {
    dropDraft(userId, saved.id);
    return opened;
  }
  // The copy keeps its own version, so an unanswered choice is asked again next time.
  return { ...opened, page: draft.page, version: draft.version, other: draft.version === saved.version ? null : saved };
}

// Saves a page to the account. `onLoad` receives a page saved somewhere else.
export function usePageSave({ userId, id, start, page, onLoad }) {
  const [stored, setStored] = useState(start.stored); // what the server has
  const [other, setOther] = useState(start.other); // a newer version from somewhere else
  const [trouble, setTrouble] = useState(null);
  const version = useRef(start.version);
  const sending = useRef(false);
  const now = useRef({});
  now.current = { page, stored, other, onLoad };

  const keepCopy = useCallback(() => save(keyOf(userId, id), { version: version.current, page: now.current.page }), [userId, id]);

  const send = useCallback(async () => {
    const { page: sent, stored: before, other: waiting } = now.current;
    if (sending.current || waiting || sent === before) return;
    sending.current = true;
    keepCopy();
    const accepted = (newVersion) => {
      version.current = newVersion;
      if (now.current.page === sent) dropDraft(userId, id);
      else keepCopy();
      setStored(sent);
      setTrouble(null);
    };
    try {
      accepted((await api('PUT', `/pages/${id}`, { version: version.current, ...toServer(sent) })).version);
    } catch (error) {
      const theirs = error.status === 409 && error.answer?.page ? fromServer(error.answer.page) : null;
      if (theirs && same(theirs.page, sent)) accepted(theirs.version);
      else if (theirs) setOther(theirs);
      else setTrouble({ status: error.status, message: error.status ? error.message : OFFLINE, page: sent });
    }
    sending.current = false;
  }, [userId, id, keepCopy]);

  const adopt = useCallback((theirs) => {
    version.current = theirs.version;
    dropDraft(userId, id);
    setOther(null);
    setTrouble(null);
    setStored(theirs.page);
    now.current.onLoad(theirs.page);
  }, [userId, id]);

  useEffect(() => {
    if (page === stored || other) return undefined;
    const copyTimer = setTimeout(keepCopy, DELAY);
    const failedBefore = trouble?.page === page;
    const pointless = failedBefore && NO_USE_REPEATING.includes(trouble.status);
    const sendTimer = pointless ? undefined : setTimeout(send, failedBefore ? RETRY : DELAY);
    return () => {
      clearTimeout(copyTimer);
      clearTimeout(sendTimer);
    };
  }, [page, stored, other, trouble, send, keepCopy]);

  useEffect(() => {
    const isWaiting = () => now.current.page !== now.current.stored;
    const saveNow = () => {
      flushSync(flushDrafts); // collect words still being typed
      if (!isWaiting()) return;
      keepCopy();
      send();
    };
    const lookForNewer = async () => {
      const answer = await api('GET', `/pages/${id}`).catch(() => null);
      if (!answer || isWaiting() || hasDrafts() || answer.page.version <= version.current) return;
      const theirs = fromServer(answer.page);
      if (isPage(theirs.page)) adopt(theirs);
    };
    const onVisibility = () => (document.visibilityState === 'hidden' ? saveNow() : lookForNewer());
    window.addEventListener('pagehide', saveNow);
    window.addEventListener('online', send);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', saveNow);
      window.removeEventListener('online', send);
      document.removeEventListener('visibilitychange', onVisibility);
      if (isWaiting()) {
        keepCopy();
        send();
      }
    };
  }, [id, send, keepCopy, adopt]);

  const conflict = Boolean(other);
  return {
    status: page === stored && !conflict ? 'Saved' : trouble || conflict ? 'Not saved yet' : 'Saving',
    problem: trouble?.message ?? null,
    conflict,
    keepMine: () => {
      version.current = other.version;
      setStored(other.page);
      setOther(null);
    },
    loadOther: () => adopt(other),
  };
}
