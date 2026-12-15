import type { TextEntry } from "./literaryText";

export const textOrders = [
  "newest",
  "oldest",
  "titleAsc",
  "titleDesc",
  "shortest",
  "longest",
  "random",
] as const;
export type TextOrder = (typeof textOrders)[number];

export const orderSearchParam = "ordem";

const orderParamValues: Record<TextOrder, string> = {
  newest: "recentes",
  oldest: "antigos",
  titleAsc: "a-z",
  titleDesc: "z-a",
  shortest: "curtos",
  longest: "longos",
  random: "acaso",
};

export function orderFromParam(
  value: string | null,
  available: readonly TextOrder[] = textOrders,
): TextOrder {
  return (
    available.find((order) => orderParamValues[order] === value) ?? "newest"
  );
}

export function orderToParam(order: TextOrder) {
  return orderParamValues[order];
}

type Comparator = (a: TextEntry, b: TextEntry) => number;

export function sortTexts<T extends TextEntry>(
  texts: readonly T[],
  order: TextOrder,
  locale: string | undefined,
  seed = 0,
) {
  if (order === "random") return shuffle(texts, seed);

  const collator = new Intl.Collator(locale, {
    sensitivity: "base",
    numeric: true,
  });
  const byTitle: Comparator = (a, b) => collator.compare(a.title, b.title);
  const byDate: Comparator = (a, b) =>
    a.date === b.date ? 0 : a.date < b.date ? -1 : 1;
  const comparators: Record<Exclude<TextOrder, "random">, Comparator> = {
    newest: (a, b) => byDate(b, a) || byTitle(a, b),
    oldest: (a, b) => byDate(a, b) || byTitle(a, b),
    titleAsc: (a, b) => byTitle(a, b) || byDate(b, a),
    titleDesc: (a, b) => byTitle(b, a) || byDate(b, a),
    shortest: (a, b) => a.wordCount - b.wordCount || byTitle(a, b),
    longest: (a, b) => b.wordCount - a.wordCount || byTitle(a, b),
  };
  return [...texts].sort(comparators[order]);
}

export function randomSeed() {
  return Math.floor(Math.random() * 2 ** 32);
}

function shuffle<T>(items: readonly T[], seed: number) {
  const result = [...items];
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  };
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(next() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}
