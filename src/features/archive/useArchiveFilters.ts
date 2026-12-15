import { useDeferredValue, useState } from "react";
import { useTranslation } from "react-i18next";
import { useHydratedSearchParams } from "../../useHydratedSearchParams";
import {
  orderFromParam,
  orderSearchParam,
  orderToParam,
  textOrders,
  type TextOrder,
} from "../texts/ordering";
import {
  textTypeFromParam,
  textTypeSearchParam,
  textTypeToParam,
} from "../texts/textTypeFilter";
import { searchFields, type SearchField } from "./search";

export const archiveOrders = textOrders.filter((order) => order !== "random");

const queryParam = "busca";
const fieldParam = "em";
const yearParam = "ano";
const fieldParamValues: Record<SearchField, string> = {
  all: "",
  title: "titulo",
  content: "conteudo",
};

export type ArchiveFilterState = ReturnType<typeof useArchiveFilters>;

export function useArchiveFilters(years: readonly number[]) {
  const { t } = useTranslation();
  const [params, updateParams, paramsPending] = useHydratedSearchParams();
  const [draft, setDraft] = useState<string>();
  const query = draft ?? params.get(queryParam) ?? "";
  const deferredQuery = useDeferredValue(query);
  const field =
    searchFields.find(
      (item) => fieldParamValues[item] === params.get(fieldParam),
    ) ?? "all";
  const year = years.find((item) => String(item) === params.get(yearParam));
  const type = textTypeFromParam(params.get(textTypeSearchParam), t);
  const order = orderFromParam(params.get(orderSearchParam), archiveOrders);

  return {
    query,
    deferredQuery,
    field,
    year,
    type,
    order,
    filtered:
      query.trim() !== "" ||
      field !== "all" ||
      year !== undefined ||
      type !== undefined,
    pending: paramsPending || query !== deferredQuery,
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
      updateParams({
        [textTypeSearchParam]: textTypeToParam(value, t),
      });
    },
    setOrder(value: TextOrder) {
      updateParams({
        [orderSearchParam]: value === "newest" ? "" : orderToParam(value),
      });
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
