import { describe, expect, it } from "vitest";
import { parseText } from "../texts/collection.server";
import type { Block } from "../texts/literaryText";
import { fullText } from "../texts/pagination";
import { feedLines, textOpening, widestLineLength } from "./opening";

type Content = (string | string[])[];

function text(type: "prose" | "poem", content: Content) {
  return parseText("texto.json", {
    slug: "texto",
    title: "Texto",
    type,
    date: "2026",
    content,
  });
}

function chapters(...sections: { title?: string; content: Content }[]) {
  return parseText("texto.json", {
    slug: "texto",
    title: "Texto",
    type: "prose",
    date: "2026",
    chapters: sections,
  });
}

function paragraph(lines: number) {
  const length = lines * widestLineLength;
  return `${"palavra ".repeat(length).slice(0, length - 1)}.`;
}

function stanza(count: number) {
  return Array.from({ length: count }, (_, index) => `verso ${index},`);
}

function openingBlocks(content: Parameters<typeof textOpening>[0]) {
  return textOpening(content).sections.flatMap((section) => section.blocks);
}

function paragraphText(block: Block) {
  return block.kind === "paragraph" ? block.text : "";
}

describe("textOpening", () => {
  it.each([
    ["prose", text("prose", [paragraph(10), paragraph(feedLines - 10)])],
    ["poem", text("poem", [stanza(10), stanza(feedLines - 10)])],
  ])("includes a whole %s that fits in the line bound", (_, short) => {
    expect(textOpening(short)).toEqual({
      sections: fullText(short),
      complete: true,
    });
  });

  it("stops after the whole blocks that reach the line bound", () => {
    const blocks = [stanza(feedLines - 4), paragraph(4), stanza(2)];

    expect(openingBlocks(text("prose", blocks))).toEqual([
      { kind: "stanza", verses: blocks[0] },
      { kind: "paragraph", text: blocks[1] },
    ]);
    expect(textOpening(text("prose", blocks)).complete).toBe(false);
  });

  it("cuts the paragraph that crosses the line bound at a word", () => {
    const long = paragraph(feedLines);

    const [first, cut] = openingBlocks(text("prose", [paragraph(4), long]));

    expect(first).toEqual({ kind: "paragraph", text: paragraph(4) });
    expect(paragraphText(cut)).toMatch(/palavra…$/);
    expect(long.startsWith(paragraphText(cut).slice(0, -1))).toBe(true);
    expect(paragraphText(cut).length).toBeLessThanOrEqual(
      (feedLines - 4) * widestLineLength + 1,
    );
  });

  it("cuts the stanza that crosses the line bound at a verse", () => {
    const verses = stanza(feedLines);

    const [, cut] = openingBlocks(text("poem", [stanza(4), verses]));

    expect(cut).toEqual({ kind: "stanza", verses: verses.slice(0, -4) });
  });

  it("counts neither chapter titles nor section breaks", () => {
    const half = feedLines / 2;
    const opening = textOpening(
      chapters(
        { title: "I", content: [paragraph(half)] },
        { content: [stanza(half)] },
        { title: "III", content: [paragraph(1)] },
      ),
    );

    expect(
      opening.sections.map(({ index, title, blocks }) => ({
        index,
        title,
        blocks: blocks.length,
      })),
    ).toEqual([
      { index: 0, title: "I", blocks: 1 },
      { index: 1, title: undefined, blocks: 1 },
    ]);
    expect(opening.complete).toBe(false);
  });
});
