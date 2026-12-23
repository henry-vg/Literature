import { useDeferredValue, useEffect, useEffectEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { useEntryState } from "../../useEntryState";
import { useHydratedSearchParams } from "../../useHydratedSearchParams";
import {
  orderFromParam,
  orderSearchParam,
  orderToParam,
  randomSeed,
  type TextOrder,
} from "./ordering";
import { searchFields, type SearchField } from "./search";
import {
  textTypeFromParam,
  textTypeSearchParam,
  textTypeToParam,
} from "./textTypeFilter";

export const collectionViews = ["reading", "index"] as const;
export type CollectionView = (typeof collectionViews)[number];

const viewParam = "vista";
const queryParam = "busca";
const fieldParam = "em";
const yearParam = "ano";
const viewParamValues: Record<CollectionView, string> = {
  reading: "",
  index: "indice",
};
const fieldParamValues: Record<SearchField, string> = {
  all: "",
  title: "titulo",
  content: "conteudo",
};

export type CollectionFilterState = ReturnType<typeof useCollectionFilters>;

export function useCollectionFilters(years: readonly number[]) {
  const { t } = useTranslation();
  const [params, updateParams, paramsPending] = useHydratedSearchParams();
  const [storedSeed, storeSeed, seedPending] = useEntryState<number>("seed");
  const [fallbackSeed] = useState(randomSeed);
  const [draft, setDraft] = useState<string>();
  const query = draft ?? params.get(queryParam) ?? "";
  const deferredQuery = useDeferredValue(query);
  const view =
    collectionViews.find(
      (item) => viewParamValues[item] === (params.get(viewParam) ?? ""),
    ) ?? "reading";
  const field =
    searchFields.find(
      (item) => fieldParamValues[item] === params.get(fieldParam),
    ) ?? "all";
  const year = years.find((item) => String(item) === params.get(yearParam));
  const type = textTypeFromParam(params.get(textTypeSearchParam), t);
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
      if (viewParamValues[value]) next.set(viewParam, viewParamValues[value]);
      else next.delete(viewParam);
      return `?${next}`;
    },
    setView(value: CollectionView) {
      updateParams({ [viewParam]: viewParamValues[value] });
    },
    setQuery(value: string) {
      setDraft(value);
      updateParams({ [queryParam]: value.trim() });
    },
    setField(value: SearchField) {
      updateParams({ [fieldParam]: fieldParamValues[value] });
    },
    setYear(value: number | undefined) {
      updateParams({ [yearParam]: value === undefined ? "" : String(value) });
    },
    setType(value: string | undefined) {
      updateParams({ [textTypeSearchParam]: textTypeToParam(value, t) });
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
        [textTypeSearchParam]: "",
      });
    },
  };
}
