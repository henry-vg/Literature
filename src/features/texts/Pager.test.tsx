import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import Pager from "./Pager";

function renderPager(page: number, total: number) {
  render(
    <MemoryRouter>
      <Pager slug="texto" page={page} total={total} />
    </MemoryRouter>,
  );
  const pages = screen.getByRole("list");
  return {
    links: within(pages)
      .getAllByRole("link")
      .map((link) => link.textContent),
    items: within(pages).getAllByRole("listitem", { hidden: true }).length,
  };
}

describe("Pager", () => {
  it("lists every page of a short sequence", () => {
    const { links, items } = renderPager(2, 3);

    expect(links).toEqual(["1", "2", "3"]);
    expect(items).toBe(3);
    expect(
      screen
        .getByRole("link", { name: "Página 2" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      screen.getByRole("link", { name: "Anterior" }).getAttribute("href"),
    ).toBe("/textos/texto");
    expect(
      screen.getByRole("link", { name: "Próxima" }).getAttribute("href"),
    ).toBe("/textos/texto/3");
  });

  it("replaces distant pages with gaps around the current page", () => {
    const { links, items } = renderPager(6, 12);

    expect(links).toEqual(["1", "5", "6", "7", "12"]);
    expect(items).toBe(7);
  });

  it("keeps the same number of items at the ends of a long sequence", () => {
    const first = renderPager(1, 12);
    expect(first.links).toEqual(["1", "2", "3", "4", "5", "12"]);
    expect(first.items).toBe(7);
    expect(screen.queryByRole("link", { name: "Anterior" })).toBeNull();
  });
});
