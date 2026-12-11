import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/createClient";

/**
 * Run a Supabase query on mount (and when deps change).
 * `run` receives the client and returns a query builder or promise of { data, error }.
 */
export function useSupabaseQuery(run, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const runQuery = useCallback(run, deps);

  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ ...s, loading: true, error: null }));

    Promise.resolve(runQuery(supabase))
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) throw error;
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
  }, [runQuery, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  return { ...state, reload };
}
