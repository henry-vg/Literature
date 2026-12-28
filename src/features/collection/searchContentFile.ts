import { loadCollection } from "../texts/collection.server";
import { blockText } from "../texts/literaryText";
import type { SearchContent } from "./search";

export async function loader() {
  const { texts } = await loadCollection();
  const content: SearchContent = Object.fromEntries(
    texts.map(({ slug, sections }) => [
      slug,
      sections.flatMap(({ blocks }) => blocks.map(blockText)).join("\n"),
    ]),
  );
  return Response.json(content);
}
