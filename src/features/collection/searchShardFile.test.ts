import { describe, expect, it } from "vitest";
import { searchDataPath } from "../../paths";
import { loadCollection } from "../texts/collection.server";

describe("search shard file", () => {
  it("serves the words of a shard", async () => {
    const response = await fetch(searchDataPath("title", "ze"));
    const { texts } = await loadCollection();
    const position = texts.findIndex((text) => text.slug === "zelus");

    expect(await response.json()).toEqual({ zelus: [position] });
  });

  it.each(["/data/search/title/xy.json", "/data/search/author/ze.json"])(
    "does not serve %s",
    async (path) => {
      expect((await fetch(path)).status).toBe(404);
    },
  );
});
