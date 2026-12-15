import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import type { Ref } from "react";
import { useTranslation } from "react-i18next";
import { SearchIcon } from "../../icons";
import type { TextOrder } from "../texts/ordering";
import { formatTextDate } from "../texts/textDate";
import TextTypeSelect from "../texts/TextTypeSelect";
import { archiveOrders, type ArchiveFilterState } from "./useArchiveFilters";

const fieldOptions = [
  { name: "title", other: "content" },
  { name: "content", other: "title" },
] as const;

export default function ArchiveFilters({
  filters,
  years,
  searchInputRef,
}: {
  filters: ArchiveFilterState;
  years: readonly number[];
  searchInputRef: Ref<HTMLInputElement>;
}) {
  const { t, i18n } = useTranslation();

  return (
    <form
      className="archive-search"
      role="search"
      onSubmit={(event) => event.preventDefault()}
    >
      <label className="search-field">
        <SearchIcon />
        <span className="visually-hidden">{t("archive.search")}</span>
        <input
          ref={searchInputRef}
          type="search"
          value={filters.query}
          placeholder={t("archive.searchPlaceholder")}
          onChange={(event) => filters.setQuery(event.target.value)}
        />
      </label>
      <div className="archive-filters">
        <fieldset className="field-options">
          <legend>{t("archive.field.legend")}</legend>
          {fieldOptions.map(({ name, other }) => (
            <label key={name}>
              <input
                type="checkbox"
                checked={filters.field !== other}
                onChange={() =>
                  filters.setField(filters.field === other ? "all" : other)
                }
              />
              {t(`archive.field.${name}`)}
            </label>
          ))}
        </fieldset>
        <div className="archive-selects">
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
            inputProps={{ "aria-label": t("archive.year.label") }}
          >
            <MenuItem value="">{t("archive.year.any")}</MenuItem>
            {years.map((item) => (
              <MenuItem key={item} value={String(item)}>
                {formatTextDate(String(item), i18n.resolvedLanguage)}
              </MenuItem>
            ))}
          </Select>
          <Select<TextOrder>
            size="small"
            value={filters.order}
            onChange={(event) =>
              filters.setOrder(event.target.value as TextOrder)
            }
            inputProps={{ "aria-label": t("archive.orderLabel") }}
          >
            {archiveOrders.map((item) => (
              <MenuItem key={item} value={item}>
                {t(`order.${item}`)}
              </MenuItem>
            ))}
          </Select>
        </div>
      </div>
    </form>
  );
}
