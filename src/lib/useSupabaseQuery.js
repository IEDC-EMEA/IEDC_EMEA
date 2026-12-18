import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/createClient";

// Results of keyed queries, kept for a short time. A page can then open already filled in when
// something fetched its data a moment earlier (the /launch page does), and the same query
// asked for twice at once is only sent once.
const FRESH_MS = 45_000;
const cache = new Map(); // key -> { at, done, data, promise }
const fresh = (key) => {
  const hit = key && cache.get(key);
  return hit && Date.now() - hit.at < FRESH_MS ? hit : null;
};
const unwrap = ({ data, error }) => {
  if (error) throw error;
  return data;
};

/** Starts (or reuses) a keyed query. Resolves with its data. */
export function prefetchQuery(key, run) {
  const hit = fresh(key);
  if (hit) return hit.promise;
  const entry = { at: Date.now(), done: false, data: null };
  entry.promise = Promise.resolve(run(supabase))
    .then(unwrap)
    .then((data) => Object.assign(entry, { done: true, data }).data)
    .catch((error) => {
      cache.delete(key);
      throw error;
    });
  cache.set(key, entry);
  return entry.promise;
}

/**
 * Run a Supabase query on mount (and when deps change).
 * `run` receives the client and returns a query builder or promise of { data, error }.
 * `key` (optional) shares the result with other callers for a short while.
 */
export function useSupabaseQuery(run, deps = [], key = null) {
  const [state, setState] = useState(() => {
    const hit = fresh(key);
    return hit?.done ? { data: hit.data, loading: false, error: null } : { data: null, loading: true, error: null };
  });
  const [tick, setTick] = useState(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const runQuery = useCallback(run, deps);

  useEffect(() => {
    let cancelled = false;
    if (key && tick) cache.delete(key); // reload() always asks again
    const hit = fresh(key);
    if (!hit?.done) setState((s) => ({ ...s, loading: true, error: null }));

    (key ? prefetchQuery(key, runQuery) : Promise.resolve(runQuery(supabase)).then(unwrap))
      .then((data) => {
        if (cancelled) return;
        setState({ data, loading: false, error: null });
      })
      .catch((error) => {
        if (cancelled) return;
        console.error(error);
        setState({ data: null, loading: false, error });
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runQuery, tick, key]);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  return { ...state, reload };
}
