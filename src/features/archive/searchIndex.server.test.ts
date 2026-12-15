import { describe, expect, it } from "vitest";
import { parseText } from "../texts/collection.server";
import { buildSearchIndex, searchIndex } from "./searchIndex.server";

const shortText = parseText("praia.json", {
  slug: "praia",
  title: "A casa da praia",
  type: "prose",
  date: "2026",
  content: ["Uma janela aberta para a casa vizinha."],
});

const longText = parseText("farol.json", {
  slug: "farol",
  title: "Janelas",
  type: "prose",
  date: "2026",
  content: [
    ...Array.from({ length: 49 }, () => "janela ".repeat(100).trim()),
    "o farol",
  ],
});

const index = buildSearchIndex([shortText, longText]);

describe("buildSearchIndex", () => {
  it("lists the texts of each title word by its first two letters", () => {
    expect(Object.fromEntries(index.title.get("ca")!)).toEqual({ casa: [0] });
    expect(Object.fromEntries(index.title.get("ja")!)).toEqual({
      janelas: [1],
    });
  });

  it("records the first page of each content word in a text", () => {
    expect(Object.fromEntries(index.content.get("ja")!)).toEqual({
      janela: [0, 1, 1, 1],
    });
    expect(Object.fromEntries(index.content.get("fa")!)).toEqual({
      farol: [1, 2],
    });
  });

  it("leaves out words with a single character", () => {
    expect(index.content.has("o")).toBe(false);
    expect(index.title.has("a")).toBe(false);
  });
});

describe("searchIndex", () => {
  it("builds the index once for each collection", () => {
    const texts = [shortText];

    expect(searchIndex(texts)).toBe(searchIndex(texts));
  });
});
