import { expect, it } from "vitest";
import { readCollection } from "../../src/features/texts/collection.server";

it("reads every text in the collection", async () => {
  await expect(readCollection("content/texts")).resolves.toBeTruthy();
});
