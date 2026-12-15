import { describe, expect, it } from "vitest";
import { parseText } from "./collection.server";
import { blockText, countWords } from "./literaryText";
import {
  excerpt,
  excerptWords,
  fullText,
  isLongText,
  longTextWords,
  paginate,
  pageTargetWords,
} from "./pagination";

function paragraphs(count: number, words: number, prefix = "p") {
  return Array.from(
    { length: count },
    (_, index) => `${prefix}${index} ${"palavra ".repeat(words - 1).trim()}`,
  );
}

function prose(content: string[]) {
  return parseText("texto.json", {
    slug: "texto",
    title: "Texto",
    type: "prose",
    date: "2026",
    content,
  });
}

function chapters(...sections: { title?: string; content: string[] }[]) {
  return parseText("texto.json", {
    slug: "texto",
    title: "Texto",
    type: "prose",
    date: "2026",
    chapters: sections,
  });
}

function pageWords(page: ReturnType<typeof fullText>) {
  return page
    .flatMap((section) => section.blocks)
    .reduce((total, block) => total + countWords(blockText(block)), 0);
}

describe("paginate", () => {
  it("keeps a text up to the long text limit on a single page", () => {
    const text = prose(paragraphs(40, longTextWords / 40));

    expect(isLongText(text)).toBe(false);
    expect(paginate(text)).toEqual([fullText(text)]);
  });

  it("splits a long text into balanced pages at paragraph boundaries", () => {
    const text = prose(paragraphs(60, 100));
    const pages = paginate(text);

    expect(isLongText(text)).toBe(true);
    expect(pages).toHaveLength(Math.round(6000 / pageTargetWords));
    expect(pages.map(pageWords)).toEqual([3000, 3000]);
    expect(pages[1][0]).toMatchObject({ index: 0, continued: true });
    expect(pages.flat().flatMap((section) => section.blocks)).toEqual(
      text.sections[0].blocks,
    );
  });

  it("starts a chapter on a new page once the current page is half full", () => {
    const text = chapters(
      { title: "I", content: paragraphs(20, 100, "a") },
      { title: "II", content: paragraphs(30, 100, "b") },
    );

    expect(
      paginate(text).map((page) =>
        page.map(({ title, continued }) => ({ title, continued })),
      ),
    ).toEqual([
      [{ title: "I", continued: false }],
      [{ title: "II", continued: false }],
    ]);
  });

  it("continues a chapter on the next page when it does not fit", () => {
    const text = chapters(
      { title: "I", content: paragraphs(10, 100, "a") },
      { title: "II", content: paragraphs(40, 100, "b") },
    );
    const pages = paginate(text);

    expect(
      pages.map((page) =>
        page.map(({ title, continued }) => ({ title, continued })),
      ),
    ).toEqual([
      [
        { title: "I", continued: false },
        { title: "II", continued: false },
      ],
      [{ title: "II", continued: true }],
    ]);
    expect(pages.map(pageWords)).toEqual([2500, 2500]);
  });
});

describe("excerpt", () => {
  it("shows whole blocks from the beginning until the excerpt length", () => {
    const text = chapters(
      { title: "I", content: paragraphs(2, 100, "a") },
      { title: "II", content: paragraphs(5, 100, "b") },
    );
    const sections = excerpt(fullText(text));

    expect(sections.map((section) => section.title)).toEqual(["I", "II"]);
    expect(pageWords(sections)).toBe(300);
    expect(pageWords(sections)).toBeGreaterThanOrEqual(excerptWords);
  });

  it("shows at least the first block", () => {
    const text = prose(paragraphs(2, 1000));

    expect(pageWords(excerpt(fullText(text)))).toBe(1000);
  });
});
