import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { ArrowOutIcon } from "../../icons";
import { textPath } from "../../paths";
import { readingMinutes, type TextEntry } from "../texts/literaryText";
import TextMeta from "../texts/TextMeta";
import Highlighted from "./Highlighted";
import { highlight, type SearchField } from "./search";
import { usePassage } from "./usePassage";

export type IndexText = TextEntry & { summary: string };

export function indexEntryId(text: TextEntry) {
  return `index-${text.slug}`;
}

export default function IndexEntry({
  text,
  terms,
  field,
  page,
}: {
  text: IndexText;
  terms: string[];
  field: SearchField;
  page?: number;
}) {
  const { t } = useTranslation();
  const contentTerms = field === "title" ? [] : terms;
  const passage = usePassage(text.slug, page, contentTerms);

  return (
    <li className="index-entry">
      <TextMeta text={text}>
        <span>{t("text.readingTime", { count: readingMinutes(text) })}</span>
      </TextMeta>
      <div className="index-entry-main">
        <h2 className="index-entry-title">
          <Link id={indexEntryId(text)} to={textPath(text.slug)}>
            <Highlighted
              segments={highlight(text.title, field === "content" ? [] : terms)}
            />
          </Link>
        </h2>
        <p className="index-excerpt">
          <Highlighted
            segments={passage ?? highlight(text.summary, contentTerms)}
          />
        </p>
      </div>
      <ArrowOutIcon className="index-arrow" />
    </li>
  );
}
