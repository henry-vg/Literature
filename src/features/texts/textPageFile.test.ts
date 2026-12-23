import { describe, expect, it } from "vitest";
import { textDataPath } from "../../paths";
import type { PageSection } from "./pagination";

describe("text page file", () => {
  it("serves the sections of a page", async () => {
    const response = await fetch(textDataPath("malesuada-cursus", 2));
    const sections: PageSection[] = await response.json();

    expect(sections[0]).toMatchObject({ title: "II. Tellus" });
  });

  it.each([
    "/data/texts/malesuada-cursus/4.json",
    "/data/texts/malesuada-cursus/0.json",
    "/data/texts/nonexistent/1.json",
  ])("does not serve %s", async (path) => {
    expect((await fetch(path)).status).toBe(404);
  });
});
