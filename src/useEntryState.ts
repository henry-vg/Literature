import { useDeferredValue, useSyncExternalStore } from "react";
import { useLocation } from "react-router";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export type EntryLocationState = { entry: string };

export function useEntryKey() {
  const { key, state } = useLocation();
  return (state as EntryLocationState | null)?.entry ?? key;
}

export function useEntryState<T>(
  scope: string,
): [T | undefined, (value: T) => void, boolean] {
  const storageKey = `${scope}:${useEntryKey()}`;
  const current = useSyncExternalStore(
    subscribe,
    () => sessionStorage.getItem(storageKey),
    () => null,
  );
  const stored = useDeferredValue(current);

  function store(value: T) {
    sessionStorage.setItem(storageKey, JSON.stringify(value));
    listeners.forEach((listener) => listener());
  }

  return [
    stored === null ? undefined : (JSON.parse(stored) as T),
    store,
    stored !== current,
  ];
}
