import { useDeferredValue, useEffect, useRef, useTransition } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useEntryKey, type EntryLocationState } from "./useEntryState";
import { useHydrated } from "./useHydrated";

const noParams = new URLSearchParams();

export function useHydratedSearchParams(): [
  URLSearchParams,
  (changes: Record<string, string>) => void,
  boolean,
] {
  const hydrated = useHydrated();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const entry = useEntryKey();
  const [navigating, startTransition] = useTransition();
  const queuedParams = useRef<{ entry: string; params: URLSearchParams }>(null);
  const requested = hydrated ? searchParams : noParams;
  const params = useDeferredValue(requested);

  useEffect(() => {
    if (!navigating) queuedParams.current = null;
  }, [navigating]);

  function updateParams(changes: Record<string, string>) {
    const queued = queuedParams.current;
    const next = new URLSearchParams(
      queued?.entry === entry ? queued.params : searchParams,
    );
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    queuedParams.current = { entry, params: next };
    const state: EntryLocationState = { entry };
    startTransition(() =>
      navigate(`?${next}`, { replace: true, preventScrollReset: true, state }),
    );
  }

  return [params, updateParams, navigating || params !== requested];
}
