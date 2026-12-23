import { layout } from "../../theme";
import type { Block, LiteraryText } from "../texts/literaryText";
import type { PageSection } from "../texts/pagination";

export type TextOpening = { sections: PageSection[]; complete: boolean };

export const feedLines = Number(layout.feedLines);
export const widestLineLength = 3 * Number(layout.textSizesPerLine);

export function textOpening(text: LiteraryText): TextOpening {
  const sections: PageSection[] = [];
  let lines = 0;
  for (const [index, section] of text.sections.entries()) {
    for (const block of section.blocks) {
      if (lines >= feedLines) return { sections, complete: false };

      const blockLines = fewestLines(block);
      if (lines + blockLines > feedLines) {
        const cut = cutBlock(block, feedLines - lines);
        appendBlock(sections, index, section.title, cut);
        return { sections, complete: false };
      }
      appendBlock(sections, index, section.title, block);
      lines += blockLines;
    }
  }
  return { sections, complete: true };
}

function fewestLines(block: Block) {
  return block.kind === "paragraph"
    ? Math.ceil(block.text.length / widestLineLength)
    : block.verses.length;
}

function cutBlock(block: Block, lines: number): Block {
  if (block.kind === "stanza") {
    return { kind: "stanza", verses: block.verses.slice(0, lines) };
  }
  const length = lines * widestLineLength;
  const space = block.text.lastIndexOf(" ", length);
  const words = block.text.slice(0, space > 0 ? space : length);
  return { kind: "paragraph", text: `${words}…` };
}

function appendBlock(
  sections: PageSection[],
  index: number,
  title: string | undefined,
  block: Block,
) {
  const current = sections.at(-1);
  if (current?.index === index) current.blocks.push(block);
  else sections.push({ index, title, blocks: [block], continued: false });
}
