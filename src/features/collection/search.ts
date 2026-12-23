import { foldText, textYear, type TextEntry } from "../texts/literaryText";
import { clipLine } from "../texts/textSummary";

export const searchFields = ["all", "title", "content"] as const;
export type SearchField = (typeof searchFields)[number];

export const searchIndexFields = ["title", "content"] as const;
export type SearchIndexField = (typeof searchIndexFields)[number];

export type SearchShard = Record<string, number[]>;

export type SearchFilters = {
  matches?: ReadonlyMap<string, number | undefined>;
  year?: number;
  type?: string;
};

export type Segment = { text: string; match: boolean };

const minWordLength = 2;
const snippetLead = 50;

export function words(value: string) {
  return (foldText(value).match(/[\p{L}\p{N}]+/gu) ?? []).filter(
    (word) => word.length >= minWordLength,
  );
}

export function searchTerms(query: string) {
  return [...new Set(words(query))];
}

export function shardKey(word: string) {
  return word.slice(0, 2).replace(/[^a-z0-9]/g, "_");
}

export function filterTexts<T extends TextEntry>(
  texts: readonly T[],
  { matches, year, type }: SearchFilters,
) {
  return texts.filter(
    (text) =>
      (matches === undefined || matches.has(text.slug)) &&
      (year === undefined || textYear(text) === year) &&
      (type === undefined || text.type === type),
  );
}

export function containsTerms(value: string, terms: string[]) {
  return matchRanges(value, terms).length > 0;
}

export function highlight(value: string, terms: string[]): Segment[] {
  const ranges = matchRanges(value, terms);
  const segments: Segment[] = [];
  let position = 0;
  for (const [start, end] of ranges) {
    if (start > position) {
      segments.push({ text: value.slice(position, start), match: false });
    }
    segments.push({ text: value.slice(start, end), match: true });
    position = end;
  }
  if (position < value.length) {
    segments.push({ text: value.slice(position), match: false });
  }
  return segments;
}

export function snippetSegments(lines: string[], terms: string[]) {
  for (const line of lines) {
    const [firstMatch] = matchRanges(line, terms);
    if (firstMatch) {
      return highlight(
        clipLine(line, Math.max(0, firstMatch[0] - snippetLead)),
        terms,
      );
    }
  }
}

function matchRanges(value: string, terms: string[]) {
  if (terms.length === 0) return [];

  let folded = "";
  const starts: number[] = [];
  const ends: number[] = [];
  let offset = 0;
  for (const character of value) {
    const end = offset + character.length;
    const foldedCharacter = foldText(character);
    if (foldedCharacter === "" && ends.length > 0) ends[ends.length - 1] = end;
    for (let unit = 0; unit < foldedCharacter.length; unit++) {
      starts.push(offset);
      ends.push(end);
    }
    folded += foldedCharacter;
    offset = end;
  }

  const ranges: [number, number][] = [];
  for (const { 0: word, index } of folded.matchAll(/[\p{L}\p{N}]+/gu)) {
    for (const term of terms) {
      if (word.startsWith(term)) {
        ranges.push([starts[index], ends[index + term.length - 1]]);
      }
    }
  }
  ranges.sort((a, b) => a[0] - b[0]);

  const merged: [number, number][] = [];
  for (const range of ranges) {
    const previous = merged.at(-1);
    if (previous && range[0] <= previous[1]) {
      previous[1] = Math.max(previous[1], range[1]);
    } else {
      merged.push([...range]);
    }
  }
  return merged;
}
