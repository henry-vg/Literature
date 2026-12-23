import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import { useState, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { ChevronIcon, SearchIcon } from "../../icons";
import { formatTextDate } from "../texts/textDate";
import { textOrders, type TextOrder } from "./ordering";
import TextTypeSelect from "./TextTypeSelect";
import {
  collectionViews,
  type CollectionFilterState,
} from "./useCollectionFilters";

const fieldOptions = [
  { name: "title", other: "content" },
  { name: "content", other: "title" },
] as const;

const filtersId = "collection-filters";

export default function CollectionControls({
  filters,
  years,
  searchInputRef,
}: {
  filters: CollectionFilterState;
  years: readonly number[];
  searchInputRef: Ref<HTMLInputElement>;
}) {
  const { t, i18n } = useTranslation();
  const [filtersOpen, setFiltersOpen] = useState(false);

  return (
    <div className="collection-controls">
      <form
        className="collection-search"
        role="search"
        onSubmit={(event) => event.preventDefault()}
      >
        <label className="search-field">
          <SearchIcon />
          <span className="visually-hidden">{t("collection.search")}</span>
          <input
            ref={searchInputRef}
            type="search"
            value={filters.query}
            placeholder={t("collection.searchPlaceholder")}
            onChange={(event) => filters.setQuery(event.target.value)}
          />
        </label>
      </form>

      <nav className="view-switch" aria-label={t("collection.view.label")}>
        {collectionViews.map((view) => (
          <Link
            key={view}
            to={filters.viewSearch(view)}
            aria-current={filters.view === view ? "page" : undefined}
            onClick={(event) => {
              event.preventDefault();
              filters.setView(view);
            }}
          >
            {t(`collection.view.${view}`)}
          </Link>
        ))}
      </nav>

      <div className="collection-refine">
        <button
          type="button"
          className="filters-toggle quiet-button"
          aria-expanded={filtersOpen}
          aria-controls={filtersId}
          onClick={() => setFiltersOpen(!filtersOpen)}
        >
          {t("collection.filters", { count: filters.refinements })}
          <ChevronIcon />
        </button>

        <div
          id={filtersId}
          className="collection-filters"
          data-open={filtersOpen || undefined}
        >
          <fieldset className="field-options">
            <legend>{t("collection.field.legend")}</legend>
            {fieldOptions.map(({ name, other }) => (
              <label key={name}>
                <input
                  type="checkbox"
                  checked={filters.field !== other}
                  onChange={() =>
                    filters.setField(filters.field === other ? "all" : other)
                  }
                />
                {t(`collection.field.${name}`)}
              </label>
            ))}
          </fieldset>
          <div className="collection-selects">
            <TextTypeSelect value={filters.type} onChange={filters.setType} />
            <Select
              size="small"
              displayEmpty
              value={filters.year === undefined ? "" : String(filters.year)}
              onChange={(event) =>
                filters.setYear(
                  event.target.value ? Number(event.target.value) : undefined,
                )
              }
              inputProps={{ "aria-label": t("collection.year.label") }}
            >
              <MenuItem value="">{t("collection.year.any")}</MenuItem>
              {years.map((item) => (
                <MenuItem key={item} value={String(item)}>
                  {formatTextDate(String(item), i18n.resolvedLanguage)}
                </MenuItem>
              ))}
            </Select>
          </div>
        </div>

        <div className="collection-order">
          <Select<TextOrder>
            size="small"
            value={filters.order}
            onChange={(event) =>
              filters.setOrder(event.target.value as TextOrder)
            }
            inputProps={{ "aria-label": t("order.label") }}
            MenuProps={{
              anchorOrigin: { vertical: "bottom", horizontal: "right" },
              transformOrigin: { vertical: "top", horizontal: "right" },
            }}
          >
            {textOrders.map((item) => (
              <MenuItem key={item} value={item}>
                {t(`order.${item}`)}
              </MenuItem>
            ))}
          </Select>
          {filters.order === "random" && (
            <button
              type="button"
              className="quiet-button"
              onClick={filters.reshuffle}
            >
              {t("order.reshuffle")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
