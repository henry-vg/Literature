import MenuItem from "@mui/material/MenuItem";
import Select from "@mui/material/Select";
import { use, useEffect, useEffectEvent, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLoaderData } from "react-router";
import { language } from "../../i18n";
import { ArrowRightIcon } from "../../icons";
import { useLoadingBar } from "../../LoadingBar";
import PageMeta from "../../PageMeta";
import { textDataPath, textPath } from "../../paths";
import { loadData } from "../../staticData";
import { useEntryState } from "../../useEntryState";
import { useHydratedSearchParams } from "../../useHydratedSearchParams";
import { useProgressiveList } from "../../useProgressiveList";
import { loadCollection } from "../texts/collection.server";
import {
  readingMinutes,
  textEntry,
  type TextEntry,
} from "../texts/literaryText";
import {
  orderFromParam,
  orderSearchParam,
  orderToParam,
  randomSeed,
  sortTexts,
  textOrders,
  type TextOrder,
} from "../texts/ordering";
import {
  excerpt,
  isLongText,
  paginate,
  type PageSection,
} from "../texts/pagination";
import TextBody from "../texts/TextBody";
import TextMeta from "../texts/TextMeta";
import {
  textTypeFromParam,
  textTypeSearchParam,
  textTypeToParam,
} from "../texts/textTypeFilter";
import TextTypeSelect from "../texts/TextTypeSelect";
import "./reading.css";

export const batchSize = 5;

export async function loader() {
  const { texts } = await loadCollection();
  const newest = sortTexts(texts, "newest", language).slice(0, batchSize);
  return {
    texts: texts.map(textEntry),
    openings: Object.fromEntries(
      newest.map((text) => [text.slug, feedSections(text, paginate(text)[0])]),
    ),
  };
}

export function shouldRevalidate() {
  return false;
}

export default function ReadingPage() {
  const { t, i18n } = useTranslation();
  const { texts, openings } = useLoaderData<typeof loader>();
  const [params, updateParams, paramsPending] = useHydratedSearchParams();
  const [storedSeed, storeSeed] = useEntryState<number>("feed-seed");
  const [fallbackSeed, setFallbackSeed] = useState(randomSeed);
  const order = orderFromParam(params.get(orderSearchParam));
  const type = textTypeFromParam(params.get(textTypeSearchParam), t);
  const seed = storedSeed ?? fallbackSeed;
  const locale = i18n.resolvedLanguage;
  const orderedTexts = useMemo(
    () =>
      sortTexts(
        type === undefined ? texts : texts.filter((text) => text.type === type),
        order,
        locale,
        seed,
      ),
    [texts, type, order, locale, seed],
  );
  const {
    visibleItems,
    hasMore,
    sentinelRef,
    showMore,
    pending: listPending,
  } = useProgressiveList(orderedTexts, {
    scope: "feed",
    batchSize,
    itemId: entryId,
  });

  useLoadingBar(paramsPending || listPending);

  function changeOrder(next: TextOrder) {
    if (next === "random") setFallbackSeed(randomSeed());
    updateParams({
      [orderSearchParam]: next === "newest" ? "" : orderToParam(next),
    });
  }

  const storeShownSeed = useEffectEvent(() => storeSeed(seed));

  useEffect(() => {
    if (order === "random" && storedSeed === undefined) storeShownSeed();
  }, [order, storedSeed]);

  return (
    <div className="feed">
      <PageMeta description={t("site.description")} />
      <header className="feed-header">
        <h1 className="visually-hidden">{t("reading.title")}</h1>
        <TextTypeSelect
          variant="standard"
          value={type}
          onChange={(value) =>
            updateParams({ [textTypeSearchParam]: textTypeToParam(value, t) })
          }
        />
        <div className="feed-order">
          {order === "random" && (
            <button
              type="button"
              className="quiet-button"
              onClick={() => changeOrder("random")}
            >
              {t("order.reshuffle")}
            </button>
          )}
          <span id="feed-order-label">{t("order.label")}</span>
          <Select<TextOrder>
            variant="standard"
            disableUnderline
            labelId="feed-order-label"
            value={order}
            onChange={(event) => changeOrder(event.target.value as TextOrder)}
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
        </div>
      </header>

      {orderedTexts.length === 0 && (
        <p className="feed-note">
          {t(texts.length === 0 ? "reading.empty" : "reading.emptyType")}
        </p>
      )}

      {visibleItems.map((text) => (
        <FeedEntry key={text.slug} text={text} sections={openings[text.slug]} />
      ))}

      {hasMore && (
        <div ref={sentinelRef} className="feed-more">
          <button type="button" className="quiet-button" onClick={showMore}>
            {t("reading.loadMore")}
          </button>
        </div>
      )}
    </div>
  );
}

function feedSections(text: TextEntry, firstPage: PageSection[]) {
  return isLongText(text) ? excerpt(firstPage) : firstPage;
}

function entryId(text: TextEntry) {
  return `text-${text.slug}`;
}

function FeedEntry({
  text,
  sections,
}: {
  text: TextEntry;
  sections?: PageSection[];
}) {
  const { t } = useTranslation();
  const long = isLongText(text);
  const titleId = `${entryId(text)}-title`;
  const body =
    sections ??
    feedSections(
      text,
      use(loadData<PageSection[]>(textDataPath(text.slug, 1))),
    );

  return (
    <article
      id={entryId(text)}
      className="entry"
      aria-labelledby={titleId}
      tabIndex={-1}
    >
      <TextMeta text={text} />
      <div className="entry-main">
        <h2 id={titleId} className="entry-title">
          <Link to={textPath(text.slug)}>{text.title}</Link>
        </h2>
        <TextBody textType={text.type} sections={body} headingLevel={3} />
        {long && (
          <p className="entry-continue">
            <Link className="text-link" to={textPath(text.slug)}>
              {t("reading.continue")}
              <ArrowRightIcon />
            </Link>
            <span>
              {t("text.readingTime", { count: readingMinutes(text) })}
            </span>
          </p>
        )}
      </div>
    </article>
  );
}
