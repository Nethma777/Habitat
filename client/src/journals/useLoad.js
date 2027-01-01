import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../accounts/api.js';

// Loads something from the server. Keeps the old answer on screen while `reload` runs.
export function useLoad(path) {
  const [state, setState] = useState({});
  const wanted = useRef(path);
  const reload = useCallback(async () => {
    wanted.current = path;
    const next = await api('GET', path).then((data) => ({ data }), (error) => ({ problem: error.message }));
    if (wanted.current === path) setState({ path, ...next });
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  return state.path === path ? { data: state.data, problem: state.problem, reload } : { reload };
}
