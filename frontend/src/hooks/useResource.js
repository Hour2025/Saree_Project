import { useCallback, useEffect, useState } from 'react';
import { errorMessage } from '../services/presentation';

// A new loader, key or refresh supersedes and cancels the previous read.
export function useResource(load, key = null) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const refresh = useCallback(() => setRevision((n) => n + 1), []);
  useEffect(() => {
    if (!load) return;
    const controller = new AbortController();
    const save = (state) => {
      if (!controller.signal.aborted) setResult({ load, key, revision, ...state });
    };
    load(controller.signal).then((data) => save({ data }), (err) => save({ error: errorMessage(err) }));
    return () => controller.abort();
  }, [load, key, revision]);
  const current = result?.load === load && result.key === key && result.revision === revision ? result : null;
  return { data: current?.data, error: current?.error, loading: Boolean(load && !current), refresh };
}
