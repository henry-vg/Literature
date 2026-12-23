import { useDeferredValue, useEffect, useEffectEvent, useState } from "react";
import { useEntryState } from "../../useEntryState";
import { useHydratedSearchParams } from "../../useHydratedSearchParams";
import { textTypes } from "../texts/literaryText";
import {
  orderFromParam,
  orderSearchParam,
  orderToParam,
  randomSeed,
  type TextOrder,
} from "./ordering";
import { searchFields, type SearchField } from "./search";

export const collectionViews = ["reading", "index"] as const;
export type CollectionView = (typeof collectionViews)[number];

const viewParam = "view";
const queryParam = "search";
const fieldParam = "field";
const yearParam = "year";
const typeParam = "type";

export type CollectionFilterState = ReturnType<typeof useCollectionFilters>;

export function useCollectionFilters(years: readonly number[]) {
  const [params, updateParams, paramsPending] = useHydratedSearchParams();
  const [storedSeed, storeSeed, seedPending] = useEntryState<number>("seed");
  const [fallbackSeed] = useState(randomSeed);
  const [draft, setDraft] = useState<string>();
  const query = draft ?? params.get(queryParam) ?? "";
  const deferredQuery = useDeferredValue(query);
  const view = params.get(viewParam) === "index" ? "index" : "reading";
  const field =
    searchFields.find((item) => item === params.get(fieldParam)) ?? "all";
  const year = years.find((item) => String(item) === params.get(yearParam));
  const type = textTypes.find((item) => item === params.get(typeParam));
  const order = orderFromParam(params.get(orderSearchParam));
  const seed = storedSeed ?? fallbackSeed;
  const refinements =
    Number(field !== "all") +
    Number(year !== undefined) +
    Number(type !== undefined);

  const storeShownSeed = useEffectEvent(() => storeSeed(seed));

  useEffect(() => {
    if (order === "random" && storedSeed === undefined) storeShownSeed();
  }, [order, storedSeed]);

  return {
    view,
    query,
    deferredQuery,
    field,
    year,
    type,
    order,
    seed,
    refinements,
    filtered: query.trim() !== "" || refinements > 0,
    pending: paramsPending || seedPending || query !== deferredQuery,
    viewSearch(value: CollectionView) {
      const next = new URLSearchParams(params);
      if (value === "index") next.set(viewParam, value);
      else next.delete(viewParam);
      return `?${next}`;
    },
    setView(value: CollectionView) {
      updateParams({ [viewParam]: value === "index" ? value : "" });
    },
    setQuery(value: string) {
      setDraft(value);
      updateParams({ [queryParam]: value.trim() });
    },
    setField(value: SearchField) {
      updateParams({ [fieldParam]: value === "all" ? "" : value });
    },
    setYear(value: number | undefined) {
      updateParams({ [yearParam]: value === undefined ? "" : String(value) });
    },
    setType(value: string | undefined) {
      updateParams({ [typeParam]: value ?? "" });
    },
    setOrder(value: TextOrder) {
      if (value === "random") storeSeed(randomSeed());
      updateParams({
        [orderSearchParam]: value === "newest" ? "" : orderToParam(value),
      });
    },
    reshuffle() {
      storeSeed(randomSeed());
    },
    clear() {
      setDraft("");
      updateParams({
        [queryParam]: "",
        [fieldParam]: "",
        [yearParam]: "",
        [typeParam]: "",
      });
    },
  };
}
