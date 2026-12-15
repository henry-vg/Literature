import { describe, expect, it } from "vitest";
import { i18n } from "../../i18n";
import { parseText } from "./collection.server";
import {
  blockText,
  countWords,
  foldText,
  readingMinutes,
  textTypes,
  textYear,
} from "./literaryText";

const poem = {
  slug: "tarde",
  title: "Tarde",
  type: "poem",
  date: "2026-12",
  content: [["A tarde se desfaz", "    nos contornos  "], ["da janela."]],
};

describe("textTypes", () => {
  it("has a translated name for every type", () => {
    expect(
      textTypes.filter((type) => !i18n.exists(`textType.${type}`)),
    ).toEqual([]);
  });
});

describe("text helpers", () => {
  const text = parseText("tarde.json", poem);

  it("joins verses with line breaks", () => {
    expect(blockText(text.sections[0].blocks[0])).toBe(
      "A tarde se desfaz\n    nos contornos",
    );
  });

  it("counts words separated by any whitespace", () => {
    expect(countWords("  um\tdois\ntrês  ")).toBe(3);
    expect(countWords("   ")).toBe(0);
  });

  it("folds accents and letter case", () => {
    expect(foldText("Coração ÁRVORE Pé")).toBe("coracao arvore pe");
  });

  it("reads the year of partial dates", () => {
    expect(textYear(text)).toBe(2026);
  });

  it("estimates at least one minute of reading", () => {
    expect(readingMinutes(text)).toBe(1);
    expect(readingMinutes({ ...text, wordCount: 1000 })).toBe(5);
  });
});
