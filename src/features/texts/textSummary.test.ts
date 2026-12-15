import { describe, expect, it } from "vitest";
import { parseText } from "./collection.server";
import { blockLine, clipLine, textSummary } from "./textSummary";

describe("blockLine", () => {
  it("joins the verses of a stanza with slashes", () => {
    expect(
      blockLine({ kind: "stanza", verses: ["A tarde", "    se desfaz"] }),
    ).toBe("A tarde / se desfaz");
  });

  it("keeps a paragraph as it is", () => {
    expect(blockLine({ kind: "paragraph", text: "Um parágrafo." })).toBe(
      "Um parágrafo.",
    );
  });
});

describe("clipLine", () => {
  const sentence = "palavra ".repeat(40).trim();

  it("keeps a short line", () => {
    expect(clipLine("Uma linha curta.")).toBe("Uma linha curta.");
  });

  it("cuts a long line at a word boundary", () => {
    const clipped = clipLine(`${sentence}, fim`);

    expect(clipped).toMatch(/^palavra( palavra)*…$/);
    expect(clipped.length).toBeLessThanOrEqual(161);
  });

  it("starts after a word boundary when clipping from the middle", () => {
    expect(clipLine("começo meio fim", 3)).toBe("…meio fim");
  });
});

it("summarizes a text with its first block", () => {
  const text = parseText("tarde.json", {
    slug: "tarde",
    title: "Tarde",
    type: "poem",
    date: "2026",
    content: [["A tarde se desfaz", "nos contornos da janela."], ["Depois"]],
  });

  expect(textSummary(text)).toBe(
    "A tarde se desfaz / nos contornos da janela.",
  );
});
