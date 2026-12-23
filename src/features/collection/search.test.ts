import { describe, expect, it } from "vitest";
import { parseText } from "../texts/collection.server";
import { textEntry } from "../texts/literaryText";
import { blockLine } from "../texts/textSummary";
import {
  filterTexts,
  highlight,
  searchTerms,
  shardKey,
  snippetSegments,
  words,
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
const silenceLines = silence.sections[0].blocks.map(blockLine);

function marked(segments: Segment[] = []) {
  return segments.filter((segment) => segment.match).map(({ text }) => text);
}

function joined(segments: Segment[] = []) {
  return segments.map(({ text }) => text).join("");
}

describe("words", () => {
  it("splits folded words and skips single characters", () => {
    expect(words("Pé-de-moleque, a CASA! 1984")).toEqual([
      "pe",
      "de",
      "moleque",
      "casa",
      "1984",
    ]);
  });
});

describe("searchTerms", () => {
  it("keeps each searchable word of the query once", () => {
    expect(searchTerms("  Silêncio   CASA casa a ")).toEqual([
      "silencio",
      "casa",
    ]);
    expect(searchTerms("   ")).toEqual([]);
  });
});

describe("shardKey", () => {
  it("takes the first two characters of a word", () => {
    expect(shardKey("coracao")).toBe("co");
    expect(shardKey("1984")).toBe("19");
  });

  it("replaces characters that do not fit a file name", () => {
    expect(shardKey("ørken")).toBe("_r");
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
    expect(slugs({ matches: new Map([["tarde", 1]]) })).toEqual(["tarde"]);
    expect(slugs({ matches: new Map() })).toEqual([]);
  });

  it("filters by publication year", () => {
    expect(slugs({ year: 2025 })).toEqual(["tarde"]);
    expect(slugs({ year: 2025, matches: new Map([["silencio", 1]]) })).toEqual(
      [],
    );
  });

  it("filters by text type", () => {
    expect(slugs({ type: "poem" })).toEqual(["tarde"]);
    expect(slugs({ type: "prose" })).toEqual(["silencio"]);
  });
});

describe("highlight", () => {
  it("marks the beginning of matching words in the original text", () => {
    const segments = highlight("A arquitetura do Silêncio", [
      "silencio",
      "arq",
    ]);

    expect(joined(segments)).toBe("A arquitetura do Silêncio");
    expect(marked(segments)).toEqual(["arq", "Silêncio"]);
  });

  it("ignores terms in the middle of a word", () => {
    expect(marked(highlight("tardes", ["arde"]))).toEqual([]);
  });

  it("merges overlapping matches", () => {
    expect(marked(highlight("tardes", ["tard", "tarde"]))).toEqual(["tarde"]);
  });

  it("keeps combining marks inside the match", () => {
    expect(marked(highlight("Sile\u0302ncio", ["silencio"]))).toEqual([
      "Sile\u0302ncio",
    ]);
  });

  it("returns the whole text when nothing matches", () => {
    expect(highlight("Tarde", ["noite"])).toEqual([
      { text: "Tarde", match: false },
    ]);
  });
});

describe("snippetSegments", () => {
  it("shows the passage around the first match", () => {
    const segments = snippetSegments(silenceLines, ["coracao"]);

    expect(joined(segments)).toMatch(
      /^….*CORAÇÃO antigo, e o resto era espera\.$/,
    );
    expect(marked(segments)).toEqual(["CORAÇÃO"]);
  });

  it("highlights every term in the chosen line", () => {
    const segments = snippetSegments(silenceLines, ["pe", "casa"]);

    expect(joined(segments)).toBe("A casa permanecia de pé.");
    expect(marked(segments)).toEqual(["casa", "pe", "pé"]);
  });

  it("finds nothing when no line matches", () => {
    expect(snippetSegments(silenceLines, ["janela"])).toBeUndefined();
  });
});
