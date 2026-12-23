import { describe, expect, it } from "vitest";
import { openingDataPath } from "../../paths";
import type { TextOpening } from "./opening";

describe("opening file", () => {
  it("serves the opening of a text", async () => {
    const response = await fetch(openingDataPath("malesuada-cursus"));
    const opening: TextOpening = await response.json();

    expect(opening.complete).toBe(false);
    expect(opening.sections).toMatchObject([{ index: 0, title: "I. Porta" }]);
  });

  it.each(["/dados/aberturas/inexistente.json", "/dados/aberturas/zelus"])(
    "does not serve %s",
    async (path) => {
      expect((await fetch(path)).status).toBe(404);
    },
  );
});
