import { use } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { ArrowRightIcon } from "../../icons";
import { openingDataPath, textPath } from "../../paths";
import { loadData } from "../../staticData";
import { readingMinutes, type TextEntry } from "../texts/literaryText";
import TextBody from "../texts/TextBody";
import TextMeta from "../texts/TextMeta";
import { blockLine } from "../texts/textSummary";
import Highlighted from "./Highlighted";
import type { TextOpening } from "./opening";
import { containsTerms, highlight, type SearchField } from "./search";
import { usePassage } from "./usePassage";

export function readingEntryId(text: TextEntry) {
  return `text-${text.slug}`;
}

export default function ReadingEntry({
  text,
  opening,
  terms,
  field,
  page,
}: {
  text: TextEntry;
  opening?: TextOpening;
  terms: string[];
  field: SearchField;
  page?: number;
}) {
  const { t } = useTranslation();
  const { sections, complete } =
    opening ?? use(loadData<TextOpening>(openingDataPath(text.slug)));
  const contentTerms = field === "title" ? [] : terms;
  const openingMatches = sections.some((section) =>
    section.blocks.some((block) =>
      containsTerms(blockLine(block), contentTerms),
    ),
  );
  const passage = usePassage(
    text.slug,
    openingMatches ? undefined : page,
    contentTerms,
  );
  const titleId = `${readingEntryId(text)}-title`;

  return (
    <article
      id={readingEntryId(text)}
      className="entry"
      aria-labelledby={titleId}
      tabIndex={-1}
    >
      <TextMeta text={text} />
      <div className="entry-main">
        <h2 id={titleId} className="entry-title">
          <Link to={textPath(text.slug)}>
            <Highlighted
              segments={highlight(text.title, field === "content" ? [] : terms)}
            />
          </Link>
        </h2>
        {passage ? (
          <p className="entry-passage">
            <Highlighted segments={passage} />
          </p>
        ) : (
          <TextBody
            textType={text.type}
            sections={sections}
            headingLevel={3}
            renderText={
              openingMatches
                ? (value) => (
                    <Highlighted segments={highlight(value, contentTerms)} />
                  )
                : undefined
            }
          />
        )}
        {(passage || !complete) && (
          <p className="entry-continue">
            <Link className="text-link" to={textPath(text.slug)}>
              {t("collection.continue")}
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
