import { describe, expect, it } from "vitest";
import { parseText } from "../texts/collection.server";
import { blockText, textEntry } from "../texts/literaryText";
import {
  filterTexts,
  highlight,
  normalizeQuery,
  searchPattern,
  searchTexts,
  snippetSegments,
  type SearchField,
  type SearchFilters,
  type Segment,
} from "./search";

const silence = parseText("silencio.json", {
  slug: "silencio",
  title: "A arquitetura do silêncio",
  type: "prose",
  date: "2026-12-18",
  content: [
    "A casa permanecia de pé.",
    `${"Havia poeira nos cômodos. ".repeat(8)}Ali morava um CORAÇÃO antigo, e o resto era espera.`,
  ],
});

const afternoon = parseText("tarde.json", {
  slug: "tarde",
  title: "O que resta da tarde",
  type: "poem",
  date: "2025-04",
  content: [["A tarde se desfaz", "nos contornos da janela."]],
});

const texts = [silence, afternoon].map(textEntry);
const content = Object.fromEntries(
  [silence, afternoon].map(({ slug, sections }) => [
    slug,
    sections.flatMap(({ blocks }) => blocks.map(blockText)).join("\n"),
  ]),
);

function phrase(query: string) {
  return searchPattern(normalizeQuery(query));
}

function marked(segments: Segment[] = []) {
  return segments.filter((segment) => segment.match).map(({ text }) => text);
}

function joined(segments: Segment[] = []) {
  return segments.map(({ text }) => text).join("");
}

describe("searchTexts", () => {
  function search(query: string, field: SearchField) {
    return searchTexts(texts, content, normalizeQuery(query), field).matches;
  }

  it("requires the entire phrase in one selected field", () => {
    expect([...search("A casa", "all").keys()]).toEqual(["silencio"]);
    expect(search("A casa", "title").size).toBe(0);
    expect(search("do silencio", "title").has("silencio")).toBe(true);
    expect(search("do silencio", "content").size).toBe(0);
    expect(search("silencio a casa", "all").size).toBe(0);
  });

  it("finds a phrase continuing onto the next verse", () => {
    const matches = search("desfaz nos contornos", "content");

    expect(marked(matches.get("tarde"))).toEqual(["desfaz\nnos contornos"]);
  });

  it("completes a single word from its beginning and marks the whole word", () => {
    const matches = searchTexts(
      texts,
      { silencio: "Havia Esperança depois do desespero." },
      normalizeQuery("ÉSPER"),
      "content",
    ).matches;

    expect(marked(matches.get("silencio"))).toEqual(["Esperança"]);
  });

  it("keeps exact results when both an exact phrase and a completion exist", () => {
    const matches = searchTexts(
      texts,
      { silencio: "De quem há.", tarde: "De quem havia." },
      normalizeQuery("de quem ha"),
      "content",
    ).matches;

    expect([...matches.keys()]).toEqual(["silencio"]);
    expect(marked(matches.get("silencio"))).toEqual(["De quem há"]);
  });

  it("completes the last word of a contiguous phrase when no exact phrase exists", () => {
    expect(marked(search("coracao ant", "content").get("silencio"))).toEqual([
      "CORAÇÃO antigo",
    ]);
    expect(search("antigo cora", "content").size).toBe(0);
  });

  it.each(['"coracao ant"', "“coracao ant”"])(
    "requires an exact match inside quotes in %s",
    (query) => expect(search(query, "content").size).toBe(0),
  );

  it("finds a quoted phrase without including the quotation marks", () => {
    expect(
      marked(search('"coracao antigo"', "content").get("silencio")),
    ).toEqual(["CORAÇÃO antigo"]);
  });
});

describe("filterTexts", () => {
  function slugs(filters: SearchFilters) {
    return filterTexts(texts, filters).map((text) => text.slug);
  }

  it("keeps every text without filters", () => {
    expect(slugs({})).toEqual(["silencio", "tarde"]);
  });

  it("keeps only the texts found by the search", () => {
    expect(slugs({ matches: new Map([["tarde", undefined]]) })).toEqual([
      "tarde",
    ]);
    expect(slugs({ matches: new Map() })).toEqual([]);
  });

  it("filters by publication year", () => {
    expect(slugs({ year: 2025 })).toEqual(["tarde"]);
    expect(
      slugs({ year: 2025, matches: new Map([["silencio", undefined]]) }),
    ).toEqual([]);
  });

  it("filters by text type", () => {
    expect(slugs({ type: "poem" })).toEqual(["tarde"]);
    expect(slugs({ type: "prose" })).toEqual(["silencio"]);
  });
});

describe("highlight", () => {
  it("marks only the complete phrase, preserving case and accents", () => {
    const value = "De longe, quem sabe de QUEM há de falar?";
    const segments = highlight(value, phrase("  DE   quem ha "));

    expect(joined(segments)).toBe(value);
    expect(marked(segments)).toEqual(["de QUEM há"]);
  });

  it.each(["quem de há", "de longe quem há", "de quem havia", "desde quem há"])(
    "ignores words that do not form the exact phrase in %s",
    (value) =>
      expect(marked(highlight(value, phrase("de quem há")))).toEqual([]),
  );

  it("keeps single-letter and repeated words in the phrase", () => {
    expect(
      marked(highlight("Era a casa que a casa ouviu.", phrase("a casa"))),
    ).toEqual(["a casa", "a casa"]);
    expect(
      marked(highlight("A casa é a casa.", phrase("casa é a casa"))),
    ).toEqual(["casa é a casa"]);
  });

  it("matches punctuation literally", () => {
    expect(marked(highlight("E agora? E agora!", phrase("e agora?")))).toEqual([
      "E agora?",
    ]);
  });

  it("keeps combining marks inside the match", () => {
    expect(marked(highlight("Sile\u0302ncio", phrase("silencio")))).toEqual([
      "Sile\u0302ncio",
    ]);
  });

  it("returns the whole text when nothing matches", () => {
    expect(highlight("Tarde", phrase("noite"))).toEqual([
      { text: "Tarde", match: false },
    ]);
  });
});

describe("snippetSegments", () => {
  it("shows the passage around the first match", () => {
    const segments = snippetSegments(
      content.silencio,
      phrase("coracao antigo"),
    );

    expect(joined(segments)).toMatch(
      /^….*CORAÇÃO antigo, e o resto era espera\.$/,
    );
    expect(marked(segments)).toEqual(["CORAÇÃO antigo"]);
  });

  it("keeps a long match intact in the passage", () => {
    const value = `${"Havia poeira nos cômodos. ".repeat(10)}Ali morava um coração antigo`;
    const segments = snippetSegments(`O dia nasceu. ${value}.`, phrase(value));

    expect(marked(segments)).toEqual([value]);
  });

  it("finds nothing when no line matches", () => {
    expect(snippetSegments(content.silencio, phrase("janela"))).toBeUndefined();
  });
});
