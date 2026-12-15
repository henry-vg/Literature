import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import { useEntryState } from "./useEntryState";

type ProgressiveListOptions<T> = {
  scope: string;
  batchSize: number;
  itemId: (item: T) => string;
};

export function useProgressiveList<T>(
  items: readonly T[],
  { scope, batchSize, itemId }: ProgressiveListOptions<T>,
) {
  const [storedCount, storeCount, pending] = useEntryState<number>(scope);
  const count = storedCount ?? batchSize;
  const hasMore = count < items.length;
  const sentinelRef = useRef<HTMLDivElement>(null);
  const focusTarget = useRef<string>(null);

  const showMoreWhenNear = useEffectEvent(() => storeCount(count + batchSize));

  useEffect(() => {
    const element = sentinelRef.current;
    if (!element || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) showMoreWhenNear();
      },
      { rootMargin: "0px 0px 150% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasMore, count]);

  useLayoutEffect(() => {
    if (!focusTarget.current) return;
    document.getElementById(focusTarget.current)?.focus();
    focusTarget.current = null;
  }, [count]);

  return {
    visibleItems: items.slice(0, count),
    hasMore,
    pending,
    sentinelRef,
    showMore() {
      focusTarget.current = itemId(items[count]);
      storeCount(count + batchSize);
    },
  };
}
