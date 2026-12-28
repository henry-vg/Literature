import { foldText, textYear, type TextEntry } from "../texts/literaryText";
import { clipLine } from "../texts/textSummary";

export const searchFields = ["all", "title", "content"] as const;
export type SearchField = (typeof searchFields)[number];

export type Segment = { text: string; match: boolean };
export type SearchContent = Record<string, string>;
export type SearchMatches = ReadonlyMap<string, Segment[] | undefined>;

export type SearchFilters = {
  matches?: SearchMatches;
  year?: number;
  type?: string;
};

const snippetLead = 32;
const wordCharacter = "[\\p{L}\\p{N}]";

export function normalizeQuery(query: string) {
  return foldText(query).trim().replace(/\s+/gu, " ");
}

export function searchPattern(query: string, completeLastWord = false) {
  const phrase = query
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replaceAll(" ", "\\s+");
  const start = /^[\p{L}\p{N}]/u.test(query) ? `(?<!${wordCharacter})` : "";
  const end = /[\p{L}\p{N}]$/u.test(query)
    ? completeLastWord
      ? `${wordCharacter}*`
      : `(?!${wordCharacter})`
    : "";
  return new RegExp(`${start}${phrase}${end}`, "u");
}

export function searchTexts(
  texts: readonly TextEntry[],
  content: SearchContent | undefined,
  query: string,
  field: SearchField,
) {
  const quoted = /^(?:"(.+)"|“(.+)”)$/u.exec(query);
  const literal = (quoted?.[1] ?? quoted?.[2])?.trim();
  const singleWord = /^[\p{L}\p{N}]+$/u.test(query);
  const pattern = searchPattern(literal || query, singleWord);
  const matches = findMatches(texts, content, pattern, field);
  if (
    quoted ||
    singleWord ||
    matches.size > 0 ||
    !/[\p{L}\p{N}]$/u.test(query)
  ) {
    return { pattern, matches };
  }

  const completion = searchPattern(query, true);
  return {
    pattern: completion,
    matches: findMatches(texts, content, completion, field),
  };
}

function findMatches(
  texts: readonly TextEntry[],
  content: SearchContent | undefined,
  phrase: RegExp,
  field: SearchField,
): SearchMatches {
  const matches = new Map<string, Segment[] | undefined>();
  for (const { slug, title } of texts) {
    const body = field === "title" ? undefined : content?.[slug];
    const passage =
      body === undefined ? undefined : snippetSegments(body, phrase);
    if (passage || (field !== "content" && containsPhrase(title, phrase))) {
      matches.set(slug, passage);
    }
  }
  return matches;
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

export function containsPhrase(value: string, phrase: RegExp) {
  return phrase.test(foldText(value));
}

export function highlight(value: string, phrase?: RegExp): Segment[] {
  const segments: Segment[] = [];
  let position = 0;
  if (phrase) {
    for (const [start, end] of matchRanges(value, phrase)) {
      if (start > position) {
        segments.push({ text: value.slice(position, start), match: false });
      }
      segments.push({ text: value.slice(start, end), match: true });
      position = end;
    }
  }
  if (position < value.length) {
    segments.push({ text: value.slice(position), match: false });
  }
  return segments;
}

export function snippetSegments(
  value: string,
  phrase: RegExp,
): Segment[] | undefined {
  const [range] = matchRanges(value, phrase);
  if (!range) return undefined;

  const [start, end] = range;
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const lineEnd = value.indexOf("\n", end);
  const prefix = value.slice(lineStart, start);
  const suffix = value.slice(end, lineEnd === -1 ? undefined : lineEnd);
  const lead = prefix.slice(-snippetLead);
  const space = lead.indexOf(" ");
  const before =
    prefix.length > lead.length
      ? `…${space === -1 ? "" : lead.slice(space + 1).trimStart()}`
      : lead.trimStart();

  return [
    { text: before, match: false },
    { text: value.slice(start, end), match: true },
    { text: clipLine(suffix), match: false },
  ];
}

function* matchRanges(value: string, phrase: RegExp) {
  const matches = foldText(value).matchAll(new RegExp(phrase, "gu"));
  let match = matches.next();
  if (match.done) return;

  // A folded character may correspond to several original code units.
  const starts: number[] = [];
  const ends: number[] = [];
  let offset = 0;
  for (const character of value) {
    const end = offset + character.length;
    const length = foldText(character).length;
    if (length === 0 && ends.length > 0) ends[ends.length - 1] = end;
    for (let unit = 0; unit < length; unit++) {
      starts.push(offset);
      ends.push(end);
    }
    offset = end;
  }

  while (!match.done) {
    const { 0: text, index } = match.value;
    yield [starts[index], ends[index + text.length - 1]] as const;
    match = matches.next();
  }
}
