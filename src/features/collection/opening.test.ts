import { describe, expect, it } from "vitest";
import { parseText } from "../texts/collection.server";
import type { Block } from "../texts/literaryText";
import { fullText } from "../texts/pagination";
import { openingCharacters, openingVerses, textOpening } from "./opening";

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

function paragraph(length: number, word = "palavra") {
  return `${`${word} `.repeat(length).slice(0, length - 1)}.`;
}

function sentences(count: number, length: number) {
  return Array.from({ length: count }, (_, index) =>
    `Frase${index} ${"x".repeat(length - 9)}.`.slice(0, length),
  ).join(" ");
}

function stanza(count: number, end = ",") {
  return Array.from({ length: count }, (_, index) => `verso ${index}${end}`);
}

function openingBlocks(content: Parameters<typeof textOpening>[0]) {
  return textOpening(content).sections.flatMap((section) => section.blocks);
}

function paragraphText(block: Block) {
  return block.kind === "paragraph" ? block.text : "";
}

describe("textOpening", () => {
  it.each([
    ["prose", text("prose", [paragraph(700), paragraph(500)])],
    ["poem", text("poem", [stanza(10), stanza(10)])],
  ])("shows a short %s whole", (_, short) => {
    expect(textOpening(short)).toEqual({
      sections: fullText(short),
      complete: true,
    });
  });

  it("stops at the end of the last whole paragraph that fits", () => {
    const blocks = [paragraph(400), paragraph(400), paragraph(600)];

    expect(textOpening(text("prose", blocks))).toEqual({
      sections: [
        {
          index: 0,
          blocks: blocks.slice(0, 2).map((value) => ({
            kind: "paragraph",
            text: value,
          })),
          continued: false,
        },
      ],
      complete: false,
    });
  });

  it("cuts a long first paragraph at the end of a sentence", () => {
    const long = sentences(30, 120);
    const [block] = openingBlocks(text("prose", [long]));
    const cut = paragraphText(block);

    expect(long.startsWith(cut)).toBe(true);
    expect(cut).toMatch(/\.$/);
    expect(cut.length).toBeLessThanOrEqual(openingCharacters);
    expect(cut.length).toBeGreaterThan(openingCharacters / 2);
  });

  it("cuts a paragraph without nearby sentence ends at a word", () => {
    const [block] = openingBlocks(text("prose", [paragraph(3000)]));
    const cut = paragraphText(block);

    expect(cut).toMatch(/ palavra…$/);
    expect(cut.length).toBeLessThanOrEqual(openingCharacters + 1);
  });

  it("cuts a long stanza at a verse, preferring the end of a sentence", () => {
    const verses = stanza(30);
    verses[13] = "fim da frase.";

    const [block] = openingBlocks(text("poem", [verses, stanza(4)]));

    expect(block).toEqual({ kind: "stanza", verses: verses.slice(0, 14) });
  });

  it("cuts a long stanza at the verse limit without a sentence end", () => {
    const verses = stanza(30);

    const [block] = openingBlocks(text("poem", [verses]));

    expect(block).toEqual({
      kind: "stanza",
      verses: verses.slice(0, openingVerses),
    });
  });

  it("counts verses and characters across mixed blocks", () => {
    const verses = stanza(20);
    const blocks = openingBlocks(text("prose", [paragraph(300), verses]));

    expect(blocks).toEqual([
      { kind: "paragraph", text: paragraph(300) },
      {
        kind: "stanza",
        verses: verses.slice(0, Math.floor(0.7 * openingVerses)),
      },
    ]);
  });

  it("keeps the chapters of the opening with their titles", () => {
    const opening = textOpening(
      chapters(
        { title: "I", content: [paragraph(300)] },
        { title: "II", content: [paragraph(400), paragraph(800)] },
        { title: "III", content: [paragraph(800)] },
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
      { index: 1, title: "II", blocks: 1 },
    ]);
    expect(opening.complete).toBe(false);
  });
});
