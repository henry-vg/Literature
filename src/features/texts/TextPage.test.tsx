import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoute } from "../../renderRoute";

describe("TextPage", () => {
  it("shows a complete text with its marginal notes", async () => {
    renderRoute("/textos/aenean-sidera");

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Aenean sidera",
      }),
    ).toBeTruthy();
    expect(screen.getByText("18 dez. 2026")).toBeTruthy();
    expect(screen.getByText("Prosa")).toBeTruthy();
    expect(screen.getByText("1 min de leitura")).toBeTruthy();
    expect(
      screen.queryByRole("navigation", { name: "Páginas do texto" }),
    ).toBeNull();
    expect(document.title).toBe("Aenean sidera | Henry Galletto");
    expect(
      document
        .querySelector('meta[property="og:title"]')
        ?.getAttribute("content"),
    ).toBe("Aenean sidera");
    expect(
      document
        .querySelector('meta[name="description"]')
        ?.getAttribute("content"),
    ).toBe("Lorem ipsum dolor sit amet, consectetuer adipiscing elit.");
    expect(
      document
        .querySelector('meta[property="og:type"]')
        ?.getAttribute("content"),
    ).toBe("article");
  });

  it("separates untitled parts of a poem", async () => {
    renderRoute("/textos/duis-elementum");

    expect(await screen.findByText("Poema")).toBeTruthy();
    expect(screen.getByText("Lorem ipsum dolor sit amet.")).toBeTruthy();
    expect(screen.getByRole("separator")).toBeTruthy();
    expect(screen.getByText("Aenean laoreet semper.")).toBeTruthy();
  });

  it("divides a long text into pages", async () => {
    const { router } = renderRoute("/textos/malesuada-cursus");
    const pager = () =>
      screen.getByRole("navigation", { name: "Páginas do texto" });

    expect(await screen.findByText("Página 1 de 3")).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 2, name: "I. Porta" }),
    ).toBeTruthy();
    expect(
      within(pager())
        .getByRole("link", { name: "Página 1" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      within(pager()).queryByRole("link", { name: "Anterior" }),
    ).toBeNull();

    fireEvent.click(within(pager()).getByRole("link", { name: "Próxima" }));

    expect(await screen.findByText("Página 2 de 3")).toBeTruthy();
    expect(router.state.location.pathname).toBe("/textos/malesuada-cursus/2");
    expect(document.title).toBe("Malesuada cursus | Henry Galletto");
    expect(
      screen.getByRole("heading", { level: 2, name: "II. Tellus" }),
    ).toBeTruthy();
    expect(screen.getByText(/\bviatoribus\b/)).toBeTruthy();
    expect(screen.queryByText(/\bignibus\b/)).toBeNull();
    expect(
      within(pager())
        .getByRole("link", { name: "Anterior" })
        .getAttribute("href"),
    ).toBe("/textos/malesuada-cursus");
    expect(
      within(pager())
        .getByRole("link", { name: "Próxima" })
        .getAttribute("href"),
    ).toBe("/textos/malesuada-cursus/3");
  });

  it.each([
    "/textos/inexistente",
    "/textos/malesuada-cursus/1",
    "/textos/malesuada-cursus/4",
    "/textos/malesuada-cursus/02",
    "/textos/brevitas/2",
  ])("explains that %s does not exist", async (path) => {
    renderRoute(path);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Texto não encontrado",
      }),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: "Procurar nos textos" })
        .getAttribute("href"),
    ).toBe("/");
  });
});
