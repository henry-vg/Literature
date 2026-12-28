import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { ArrowOutIcon } from "../../icons";
import { textPath } from "../../paths";
import { readingMinutes, type TextEntry } from "../texts/literaryText";
import TextMeta from "../texts/TextMeta";
import Highlighted from "./Highlighted";
import { highlight, type Segment } from "./search";

export type IndexText = TextEntry & { summary: string };

export function indexEntryId(text: TextEntry) {
  return `index-${text.slug}`;
}

export default function IndexEntry({
  text,
  titlePhrase,
  passage,
}: {
  text: IndexText;
  titlePhrase?: RegExp;
  passage?: Segment[];
}) {
  const { t } = useTranslation();

  return (
    <li className="index-entry">
      <TextMeta text={text}>
        <span>{t("text.readingTime", { count: readingMinutes(text) })}</span>
      </TextMeta>
      <div className="index-entry-main">
        <h2 className="index-entry-title">
          <Link id={indexEntryId(text)} to={textPath(text.slug)}>
            <Highlighted segments={highlight(text.title, titlePhrase)} />
          </Link>
        </h2>
        <p className="index-excerpt">
          {passage ? <Highlighted segments={passage} /> : text.summary}
        </p>
      </div>
      <ArrowOutIcon className="index-arrow" />
    </li>
  );
}
