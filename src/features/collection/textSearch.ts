import { searchDataPath } from "../../paths";
import { loadData } from "../../staticData";
import {
  shardKey,
  type SearchField,
  type SearchIndexField,
  type SearchShard,
} from "./search";

export type TextMatches = Map<number, number | undefined>;
export type ShardKeys = Record<SearchIndexField, readonly string[]>;

const searches = new Map<string, Promise<TextMatches>>();
const noShard: SearchShard = {};

export function searchTexts(
  terms: string[],
  field: SearchField,
  shardKeys: ShardKeys,
) {
  const key = `${field}:${terms.join(" ")}`;
  let search = searches.get(key);
  if (!search) {
    search = runSearch(terms, field, shardKeys);
    search.catch(() => searches.delete(key));
    searches.set(key, search);
  }
  return search;
}

async function runSearch(
  terms: string[],
  field: SearchField,
  shardKeys: ShardKeys,
) {
  const termMatches = await Promise.all(
    terms.map((term) => matchTerm(term, field, shardKeys)),
  );
  return termMatches.reduce((result, matches) => {
    const next: TextMatches = new Map();
    for (const [id, page] of result) {
      if (matches.has(id)) next.set(id, firstPage(page, matches.get(id)));
    }
    return next;
  });
}

async function matchTerm(
  term: string,
  field: SearchField,
  shardKeys: ShardKeys,
) {
  const key = shardKey(term);
  const loadShard = (indexField: SearchIndexField) =>
    field !== "all" && field !== indexField
      ? noShard
      : shardKeys[indexField].includes(key)
        ? loadData<SearchShard>(searchDataPath(indexField, key))
        : noShard;
  const [titles, contents] = await Promise.all([
    loadShard("title"),
    loadShard("content"),
  ]);
  const matches: TextMatches = new Map();
  for (const [word, ids] of Object.entries(titles)) {
    if (!word.startsWith(term)) continue;
    for (const id of ids) {
      if (!matches.has(id)) matches.set(id, undefined);
    }
  }
  for (const [word, postings] of Object.entries(contents)) {
    if (!word.startsWith(term)) continue;
    for (let index = 0; index < postings.length; index += 2) {
      const id = postings[index];
      matches.set(id, firstPage(matches.get(id), postings[index + 1]));
    }
  }
  return matches;
}

function firstPage(page?: number, other?: number) {
  if (page === undefined) return other;
  if (other === undefined) return page;
  return Math.min(page, other);
}
