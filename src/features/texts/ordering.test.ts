import { describe, expect, it } from "vitest";
import { parseText } from "./collection.server";
import {
  orderFromParam,
  orderToParam,
  sortTexts,
  textOrders,
} from "./ordering";

function text(slug: string, title: string, date: string, words: number) {
  return parseText(`${slug}.json`, {
    slug,
    title,
    type: "prose",
    date,
    content: ["palavra ".repeat(words).trim()],
  });
}

const texts = [
  text("beta", "Beta", "2025-03-01", 30),
  text("alfa", "Alfa", "2026", 10),
  text("omega", "Ômega", "2026-01", 20),
  text("delta", "Delta", "2025-03-01", 40),
];

function titles(order: (typeof textOrders)[number], seed?: number) {
  return sortTexts(texts, order, "pt-BR", seed).map((item) => item.title);
}

describe("sortTexts", () => {
  it.each([
    ["newest", ["Ômega", "Alfa", "Beta", "Delta"]],
    ["oldest", ["Beta", "Delta", "Alfa", "Ômega"]],
    ["titleAsc", ["Alfa", "Beta", "Delta", "Ômega"]],
    ["titleDesc", ["Ômega", "Delta", "Beta", "Alfa"]],
    ["shortest", ["Alfa", "Ômega", "Beta", "Delta"]],
    ["longest", ["Delta", "Beta", "Ômega", "Alfa"]],
  ] as const)("sorts by %s", (order, expected) => {
    expect(titles(order)).toEqual(expected);
  });

  it("shuffles in a stable order for each seed", () => {
    const shuffled = titles("random", 7);

    expect(titles("random", 7)).toEqual(shuffled);
    expect([...shuffled].sort()).toEqual(["Alfa", "Beta", "Delta", "Ômega"]);
    expect(
      new Set([1, 2, 3, 4, 5, 6].map((seed) => titles("random", seed).join()))
        .size,
    ).toBeGreaterThan(1);
  });

  it("does not change the original list", () => {
    sortTexts(texts, "titleAsc", "pt-BR");
    expect(texts.map((item) => item.title)).toEqual([
      "Beta",
      "Alfa",
      "Ômega",
      "Delta",
    ]);
  });
});

describe("order search parameter", () => {
  it.each(textOrders)("round-trips %s", (order) => {
    expect(orderFromParam(orderToParam(order))).toBe(order);
  });

  it("falls back to the newest texts for unknown or unavailable values", () => {
    expect(orderFromParam(null)).toBe("newest");
    expect(orderFromParam("qualquer")).toBe("newest");
    expect(orderFromParam(orderToParam("random"), ["newest", "oldest"])).toBe(
      "newest",
    );
  });
});
