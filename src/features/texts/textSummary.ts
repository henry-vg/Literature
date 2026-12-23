import type { Block, LiteraryText } from "./literaryText";

const summaryLength = 160;

export function blockLine(block: Block) {
  return block.kind === "paragraph"
    ? block.text
    : block.verses.map((verse) => verse.trim()).join(" / ");
}

export function clipLine(value: string, start = 0, length = summaryLength) {
  const from = start > 0 ? value.indexOf(" ", start) + 1 || start : 0;
  const lead = from > 0 ? "…" : "";
  const limit = from + length;
  if (limit >= value.length) return `${lead}${value.slice(from)}`;

  const end = value.lastIndexOf(" ", limit);
  const clipped = value
    .slice(from, end > from ? end : limit)
    .replace(/[\s,;:/—–-]+$/, "");
  return `${lead}${clipped}…`;
}

export function textSummary(text: LiteraryText, length = summaryLength) {
  return clipLine(blockLine(text.sections[0].blocks[0]), 0, length);
}
