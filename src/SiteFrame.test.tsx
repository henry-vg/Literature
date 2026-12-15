import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoute } from "./renderRoute";

describe("SiteFrame", () => {
  it("marks the current page in the navigation", async () => {
    renderRoute("/arquivo");
    const navigation = await screen.findByRole("navigation", {
      name: "Principal",
    });

    expect(
      within(navigation)
        .getByRole("link", { name: "Arquivo" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      within(navigation)
        .getByRole("link", { name: "Leitura" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });

  it("moves focus to the content after changing pages", async () => {
    renderRoute("/");
    await screen.findByRole("heading", { level: 1, name: "Textos" });

    fireEvent.click(screen.getByRole("link", { name: "Arquivo" }));

    expect(
      await screen.findByRole("heading", { level: 1, name: "Arquivo" }),
    ).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("main"));
  });
});
