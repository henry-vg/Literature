import textSchema from "../../../content/text.schema.json";

export const textTypes: readonly string[] = textSchema.properties.type.enum;

export type Block =
  { kind: "paragraph"; text: string } | { kind: "stanza"; verses: string[] };

export type Section = { title?: string; blocks: Block[] };

export type TextEntry = {
  slug: string;
  title: string;
  type: string;
  date: string;
  wordCount: number;
};

export type LiteraryText = TextEntry & { sections: Section[] };

const wordsPerMinute = 200;

export function blockText(block: Block) {
  return block.kind === "paragraph" ? block.text : block.verses.join("\n");
}

export function countWords(value: string) {
  return value.match(/\S+/g)?.length ?? 0;
}

export function foldText(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export function textYear(text: TextEntry) {
  return Number(text.date.slice(0, 4));
}

export function readingMinutes(text: TextEntry) {
  return Math.max(1, Math.round(text.wordCount / wordsPerMinute));
}

export function textEntry({
  slug,
  title,
  type,
  date,
  wordCount,
}: LiteraryText): TextEntry {
  return { slug, title, type, date, wordCount };
}
