import { use } from "react";
import { Link } from "react-router";
import { ArrowOutIcon } from "../../icons";
import { textDataPath, textPath } from "../../paths";
import { loadData } from "../../staticData";
import type { TextEntry } from "../texts/literaryText";
import type { PageSection } from "../texts/pagination";
import TextMeta from "../texts/TextMeta";
import { blockLine } from "../texts/textSummary";
import {
  highlight,
  snippetSegments,
  type SearchField,
  type Segment,
} from "./search";

export type ArchiveText = TextEntry & { summary: string };

export function archiveEntryId(text: TextEntry) {
  return `archive-${text.slug}`;
}

export default function ArchiveEntry({
  text,
  terms,
  field,
  page,
}: {
  text: ArchiveText;
  terms: string[];
  field: SearchField;
  page?: number;
}) {
  const contentTerms = field === "title" ? [] : terms;
  const passage =
    page === undefined
      ? undefined
      : snippetSegments(
          use(loadData<PageSection[]>(textDataPath(text.slug, page)))
            .flatMap((section) => section.blocks)
            .map(blockLine),
          contentTerms,
        );

  return (
    <li className="archive-entry">
      <TextMeta text={text} />
      <div className="archive-entry-main">
        <h2 className="archive-entry-title">
          <Link id={archiveEntryId(text)} to={textPath(text.slug)}>
            <Highlighted
              segments={highlight(text.title, field === "content" ? [] : terms)}
            />
          </Link>
        </h2>
        <p className="archive-excerpt">
          <Highlighted
            segments={passage ?? highlight(text.summary, contentTerms)}
          />
        </p>
      </div>
      <ArrowOutIcon className="archive-arrow" />
    </li>
  );
}

function Highlighted({ segments }: { segments: Segment[] }) {
  return segments.map((segment, index) =>
    segment.match ? <mark key={index}>{segment.text}</mark> : segment.text,
  );
}
