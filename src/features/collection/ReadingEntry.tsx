import { use } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { ArrowRightIcon } from "../../icons";
import { openingDataPath, textPath } from "../../paths";
import { loadData } from "../../staticData";
import { readingMinutes, type TextEntry } from "../texts/literaryText";
import TextBody from "../texts/TextBody";
import TextMeta from "../texts/TextMeta";
import Highlighted from "./Highlighted";
import type { TextOpening } from "./opening";
import { containsPhrase, highlight, type Segment } from "./search";
import { useLineClip } from "./useLineClip";

export function readingEntryId(text: TextEntry) {
  return `text-${text.slug}`;
}

export default function ReadingEntry({
  text,
  opening,
  phrase,
  highlightTitle,
  passage,
}: {
  text: TextEntry;
  opening?: TextOpening;
  phrase?: RegExp;
  highlightTitle: boolean;
  passage?: Segment[];
}) {
  const { t } = useTranslation();
  const { sections, complete } =
    opening ?? use(loadData<TextOpening>(openingDataPath(text.slug)));
  const openingMatches =
    phrase !== undefined &&
    passage !== undefined &&
    sections.some(({ blocks }) =>
      blocks.some((block) =>
        (block.kind === "paragraph" ? [block.text] : block.verses).some(
          (line) => containsPhrase(line, phrase),
        ),
      ),
    );
  const [clip, clipRef] = useLineClip(
    `${text.slug}\n${openingMatches ? phrase.source : ""}`,
  );
  const showPassage =
    passage !== undefined && (!openingMatches || clip?.matchHidden);
  const omitted = showPassage || !complete || clip?.height !== undefined;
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
              segments={highlight(
                text.title,
                highlightTitle ? phrase : undefined,
              )}
            />
          </Link>
        </h2>
        {showPassage ? (
          <p className="entry-passage">
            <Highlighted segments={passage} />
          </p>
        ) : (
          <>
            <div
              ref={clipRef}
              className="entry-body"
              style={clip && { maxHeight: clip.height ?? "none" }}
            >
              <TextBody
                textType={text.type}
                sections={sections}
                headingLevel={3}
                renderText={
                  openingMatches
                    ? (value) => (
                        <Highlighted segments={highlight(value, phrase)} />
                      )
                    : undefined
                }
              />
            </div>
            {omitted && (
              <p className="entry-omission" aria-hidden="true">
                {t("collection.omission")}
              </p>
            )}
          </>
        )}
        {omitted && (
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
