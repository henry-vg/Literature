import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import BackToTop from "./BackToTop";

function scrollPage(top: number) {
  Object.defineProperty(window, "pageYOffset", {
    configurable: true,
    value: top,
  });
  fireEvent.scroll(window);
}

function renderPage() {
  render(
    <>
      <main id="content" tabIndex={-1} />
      <BackToTop />
    </>,
  );
}

describe("BackToTop", () => {
  afterEach(() => {
    scrollPage(0);
    vi.restoreAllMocks();
  });

  it("appears only away from the top of the page", () => {
    renderPage();
    expect(screen.queryByRole("button", { name: "Voltar ao topo" })).toBeNull();

    scrollPage(1);
    expect(screen.getByRole("button", { name: "Voltar ao topo" })).toBeTruthy();

    scrollPage(0);
    expect(screen.queryByRole("button", { name: "Voltar ao topo" })).toBeNull();
  });

  it("returns to the top and moves the focus to the content", () => {
    const scroll = vi.spyOn(window, "scrollTo");
    renderPage();
    scrollPage(800);

    fireEvent.click(screen.getByRole("button", { name: "Voltar ao topo" }));

    expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: "smooth" });
    expect(document.activeElement).toBe(screen.getByRole("main"));
  });
});
