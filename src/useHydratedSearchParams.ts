import { useDeferredValue, useTransition } from "react";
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
  const requested = hydrated ? searchParams : noParams;
  const params = useDeferredValue(requested);

  function updateParams(changes: Record<string, string>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const state: EntryLocationState = { entry };
    startTransition(() =>
      navigate(`?${next}`, { replace: true, preventScrollReset: true, state }),
    );
  }

  return [params, updateParams, navigating || params !== requested];
}
