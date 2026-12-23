import { use } from "react";
import { textDataPath } from "../../paths";
import { loadData } from "../../staticData";
import type { PageSection } from "../texts/pagination";
import { blockLine } from "../texts/textSummary";
import { snippetSegments } from "./search";

export function usePassage(
  slug: string,
  page: number | undefined,
  terms: string[],
) {
  if (page === undefined || terms.length === 0) return undefined;
  const sections = use(loadData<PageSection[]>(textDataPath(slug, page)));
  return snippetSegments(
    sections.flatMap((section) => section.blocks).map(blockLine),
    terms,
  );
}
