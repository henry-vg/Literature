import { blockText, type LiteraryText } from "../texts/literaryText";
import { paginate } from "../texts/pagination";
import { shardKey, words, type SearchIndexField } from "./search";

type Shards = Map<string, Map<string, number[]>>;

export type SearchIndex = Record<SearchIndexField, Shards>;

const indexes = new WeakMap<LiteraryText[], SearchIndex>();

export function searchIndex(texts: LiteraryText[]) {
  let index = indexes.get(texts);
  if (!index) {
    index = buildSearchIndex(texts);
    indexes.set(texts, index);
  }
  return index;
}

export function buildSearchIndex(texts: LiteraryText[]): SearchIndex {
  const index: SearchIndex = { title: new Map(), content: new Map() };
  texts.forEach((text, id) => {
    for (const word of new Set(words(text.title))) {
      addPosting(index.title, word, [id]);
    }
    const firstPages = new Map<string, number>();
    paginate(text).forEach((page, pageIndex) => {
      for (const block of page.flatMap((section) => section.blocks)) {
        for (const word of words(blockText(block))) {
          if (!firstPages.has(word)) firstPages.set(word, pageIndex + 1);
        }
      }
    });
    for (const [word, page] of firstPages) {
      addPosting(index.content, word, [id, page]);
    }
  });
  return index;
}

function addPosting(shards: Shards, word: string, posting: number[]) {
  const key = shardKey(word);
  let shard = shards.get(key);
  if (!shard) {
    shard = new Map();
    shards.set(key, shard);
  }
  const postings = shard.get(word);
  if (postings) postings.push(...posting);
  else shard.set(word, posting);
}
