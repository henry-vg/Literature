import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoute } from "./renderRoute";

describe("SiteFrame", () => {
  it("shows the identity linking to the collection", async () => {
    renderRoute("/textos/brevitas");
    const header = await screen.findByRole("banner");

    expect(
      within(header)
        .getByRole("link", { name: /^Henry Galletto/ })
        .getAttribute("href"),
    ).toBe("/");
  });

  it("moves focus to the content after changing pages", async () => {
    renderRoute("/");
    await screen.findByRole("heading", { level: 1, name: "Textos" });

    fireEvent.click(screen.getByRole("link", { name: "Brevitas" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Brevitas" }),
    ).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("main"));
  });
});
