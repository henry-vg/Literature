import { use, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router";
import { useLoadingBar } from "../../LoadingBar";
import PageMeta from "../../PageMeta";
import { useProgressiveList } from "../../useProgressiveList";
import { loadCollection } from "../texts/collection.server";
import { textEntry, textYear } from "../texts/literaryText";
import { sortTexts } from "../texts/ordering";
import { textSummary } from "../texts/textSummary";
import ArchiveEntry, { archiveEntryId, type ArchiveText } from "./ArchiveEntry";
import ArchiveFilters from "./ArchiveFilters";
import { filterTexts, searchTerms } from "./search";
import { searchIndex } from "./searchIndex.server";
import { searchTexts } from "./textSearch";
import { useArchiveFilters } from "./useArchiveFilters";
import "./archive.css";

export const archiveBatchSize = 20;

export async function loader() {
  const { texts } = await loadCollection();
  const index = searchIndex(texts);
  return {
    texts: texts.map((text): ArchiveText => ({
      ...textEntry(text),
      summary: textSummary(text),
    })),
    shardKeys: {
      title: [...index.title.keys()],
      content: [...index.content.keys()],
    },
  };
}

export function shouldRevalidate() {
  return false;
}

export default function ArchivePage() {
  const { t, i18n } = useTranslation();
  const { texts, shardKeys } = useLoaderData<typeof loader>();
  const searchInput = useRef<HTMLInputElement>(null);
  const years = useMemo(
    () => [...new Set(texts.map(textYear))].sort((a, b) => b - a),
    [texts],
  );
  const filters = useArchiveFilters(years);
  const { field, year, type, order, deferredQuery } = filters;
  const locale = i18n.resolvedLanguage;
  const terms = useMemo(() => searchTerms(deferredQuery), [deferredQuery]);
  const textMatches =
    terms.length > 0 ? use(searchTexts(terms, field, shardKeys)) : undefined;
  const matches = useMemo(
    () =>
      textMatches &&
      new Map(
        [...textMatches].map(([index, page]) => [texts[index].slug, page]),
      ),
    [textMatches, texts],
  );
  const results = useMemo(
    () => sortTexts(filterTexts(texts, { matches, year, type }), order, locale),
    [texts, matches, year, type, order, locale],
  );
  const {
    visibleItems,
    hasMore,
    sentinelRef,
    showMore,
    pending: listPending,
  } = useProgressiveList(results, {
    scope: "archive",
    batchSize: archiveBatchSize,
    itemId: archiveEntryId,
  });

  useLoadingBar(filters.pending || listPending);

  function clearSearch() {
    filters.clear();
    searchInput.current?.focus();
  }

  return (
    <div className="archive">
      <PageMeta
        title={t("archive.title")}
        description={t("archive.description")}
      />
      <h1 className="page-title">{t("archive.title")}</h1>

      <ArchiveFilters
        filters={filters}
        years={years}
        searchInputRef={searchInput}
      />

      <p className="archive-count" role="status">
        {t("archive.count", { count: results.length })}
      </p>
      {results.length > 0 ? (
        <ul className="archive-list">
          {visibleItems.map((text) => (
            <ArchiveEntry
              key={text.slug}
              text={text}
              terms={terms}
              field={field}
              page={matches?.get(text.slug)}
            />
          ))}
        </ul>
      ) : (
        <div className="archive-empty">
          <p>{t("archive.empty")}</p>
          {filters.filtered && (
            <button
              type="button"
              className="quiet-button"
              onClick={clearSearch}
            >
              {t("archive.clear")}
            </button>
          )}
        </div>
      )}
      {hasMore && (
        <div ref={sentinelRef} className="archive-more">
          <button type="button" className="quiet-button" onClick={showMore}>
            {t("archive.loadMore")}
          </button>
        </div>
      )}
    </div>
  );
}
