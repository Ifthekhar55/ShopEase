import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch, errorMessage } from "../lib/api";

interface State<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

/**
 * GETs `path` whenever it changes (pass null to skip). Out-of-order responses are ignored, and the
 * previous data stays visible while a new page/filter loads (`refreshing` is true during that time).
 */
export function useApi<T>(path: string | null) {
  const [state, setState] = useState<State<T>>({ data: null, error: null, loading: path !== null });
  const [tick, setTick] = useState(0);
  const latest = useRef(0);

  useEffect(() => {
    if (path === null) {
      setState({ data: null, error: null, loading: false });
      return;
    }
    const id = ++latest.current;
    setState((s) => ({ ...s, error: null, loading: true }));
    apiFetch<T>(path)
      .then((data) => id === latest.current && setState({ data, error: null, loading: false }))
      .catch((err) => id === latest.current && setState((s) => ({ data: s.data, error: errorMessage(err), loading: false })));
  }, [path, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, refreshing: state.loading && state.data !== null, reload };
}
