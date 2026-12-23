import { use, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useLoaderData } from "react-router";
import { language } from "../../i18n";
import { useLoadingBar } from "../../LoadingBar";
import PageMeta from "../../PageMeta";
import { useProgressiveList } from "../../useProgressiveList";
import { loadCollection } from "../texts/collection.server";
import { textEntry, textYear } from "../texts/literaryText";
import { textSummary } from "../texts/textSummary";
import CollectionControls from "./CollectionControls";
import IndexEntry, { indexEntryId, type IndexText } from "./IndexEntry";
import { textOpening } from "./opening";
import { sortTexts } from "./ordering";
import ReadingEntry, { readingEntryId } from "./ReadingEntry";
import { filterTexts, searchTerms } from "./search";
import { searchIndex } from "./searchIndex.server";
import { searchTexts } from "./textSearch";
import { useCollectionFilters } from "./useCollectionFilters";
import "./collection.css";

export const readingBatchSize = 5;
export const indexBatchSize = 20;
const indexSummaryLength = 320;

export async function loader() {
  const { texts } = await loadCollection();
  const index = searchIndex(texts);
  const newest = sortTexts(texts, "newest", language);
  return {
    texts: texts.map((text): IndexText => ({
      ...textEntry(text),
      summary: textSummary(text, indexSummaryLength),
    })),
    openings: Object.fromEntries(
      newest
        .slice(0, readingBatchSize)
        .map((text) => [text.slug, textOpening(text)]),
    ),
    shardKeys: {
      title: [...index.title.keys()],
      content: [...index.content.keys()],
    },
  };
}

export function shouldRevalidate() {
  return false;
}

export default function CollectionPage() {
  const { t, i18n } = useTranslation();
  const { texts, openings, shardKeys } = useLoaderData<typeof loader>();
  const searchInput = useRef<HTMLInputElement>(null);
  const years = useMemo(
    () => [...new Set(texts.map(textYear))].sort((a, b) => b - a),
    [texts],
  );
  const filters = useCollectionFilters(years);
  const { view, field, year, type, order, seed, deferredQuery } = filters;
  const reading = view === "reading";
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
    () =>
      sortTexts(
        filterTexts(texts, { matches, year, type }),
        order,
        locale,
        seed,
      ),
    [texts, matches, year, type, order, locale, seed],
  );
  const criteria = JSON.stringify([
    field,
    terms,
    type,
    year,
    order,
    order === "random" && seed,
  ]);
  const {
    visibleItems,
    hasMore,
    sentinelRef,
    showMore,
    pending: listPending,
  } = useProgressiveList(results, {
    scope: `${view}:${criteria}`,
    batchSize: reading ? readingBatchSize : indexBatchSize,
    itemId: reading ? readingEntryId : indexEntryId,
  });

  useLoadingBar(filters.pending || listPending);

  function clearSearch() {
    filters.clear();
    searchInput.current?.focus();
  }

  return (
    <div className="collection">
      <PageMeta description={t("site.description")} />
      <h1 className="visually-hidden">{t("collection.title")}</h1>

      <CollectionControls
        filters={filters}
        years={years}
        searchInputRef={searchInput}
      />

      <p
        className={
          reading && !filters.filtered ? "visually-hidden" : "collection-count"
        }
        role="status"
      >
        {t("collection.count", { count: results.length })}
      </p>
      {results.length === 0 ? (
        <div className="collection-empty">
          <p>
            {t(
              texts.length === 0 ? "collection.empty" : "collection.noResults",
            )}
          </p>
          {filters.filtered && (
            <button
              type="button"
              className="quiet-button"
              onClick={clearSearch}
            >
              {t("collection.clear")}
            </button>
          )}
        </div>
      ) : reading ? (
        <div className="feed">
          {visibleItems.map((text) => (
            <ReadingEntry
              key={text.slug}
              text={text}
              opening={openings[text.slug]}
              terms={terms}
              field={field}
              page={matches?.get(text.slug)}
            />
          ))}
        </div>
      ) : (
        <ul className="index-list">
          {visibleItems.map((text) => (
            <IndexEntry
              key={text.slug}
              text={text}
              terms={terms}
              field={field}
              page={matches?.get(text.slug)}
            />
          ))}
        </ul>
      )}
      {hasMore && (
        <div ref={sentinelRef} className="collection-more">
          <button type="button" className="quiet-button" onClick={showMore}>
            {t("collection.loadMore")}
          </button>
        </div>
      )}
    </div>
  );
}
