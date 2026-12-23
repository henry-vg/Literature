import { afterEach, describe, expect, it, vi } from "vitest";
import { loadCollection } from "../texts/collection.server";
import type { SearchField } from "./search";
import { searchIndex } from "./searchIndex.server";
import { searchTexts, type ShardKeys } from "./textSearch";

afterEach(() => {
  vi.restoreAllMocks();
});

async function search(terms: string[], field: SearchField) {
  const { texts } = await loadCollection();
  const index = searchIndex(texts);
  const shardKeys: ShardKeys = {
    title: [...index.title.keys()],
    content: [...index.content.keys()],
  };
  const matches = await searchTexts(terms, field, shardKeys);
  return Object.fromEntries(
    [...matches].map(([position, page]) => [texts[position].slug, page]),
  );
}

describe("searchTexts", () => {
  it("finds texts with every term at the start of a word", async () => {
    expect(await search(["aene", "side"], "title")).toEqual({
      "aenean-sidera": undefined,
    });
    expect(await search(["caelestia", "zelus"], "all")).toEqual({});
  });

  it("restricts the search to titles or content", async () => {
    expect(await search(["pluviae"], "title")).toEqual({});
    expect(await search(["pluviae"], "content")).toEqual({
      "cras-caelestia": 1,
    });
    expect(await search(["zelus"], "title")).toEqual({ zelus: undefined });
  });

  it("points to the first page where the content matches", async () => {
    expect(await search(["peregrinatio"], "content")).toEqual({
      "malesuada-cursus": 3,
    });
    expect(await search(["viatoribus", "ignibus"], "all")).toEqual({
      "malesuada-cursus": 1,
    });
  });

  it("does not request index parts that do not exist", async () => {
    const fetch = vi.spyOn(globalThis, "fetch");

    expect(await search(["xyz"], "all")).toEqual({});
    expect(fetch).not.toHaveBeenCalled();
  });

  it("reuses the search for the same terms", () => {
    const shardKeys: ShardKeys = { title: [], content: [] };

    expect(searchTexts(["casa"], "all", shardKeys)).toBe(
      searchTexts(["casa"], "all", shardKeys),
    );
  });
});
