import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderRoute } from "../../renderRoute";
import { loadCollection } from "../texts/collection.server";
import { sortTexts } from "../texts/ordering";

let revealSentinel: () => void;

class FakeIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    revealSentinel = () =>
      callback(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        this as unknown as IntersectionObserver,
      );
  }
  observe() {}
  disconnect() {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function feedTitles() {
  return screen
    .getAllByRole("article")
    .map(
      (article) =>
        within(article).getByRole("heading", { level: 2 }).textContent,
    );
}

async function renderFeed(path: string) {
  const rendered = renderRoute(path);
  await screen.findAllByRole("article");
  return rendered;
}

async function chooseOrder(name: string) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: /Ordenar por/ }));
  await act(async () => {
    fireEvent.click(screen.getByRole("option", { name }));
  });
}

async function click(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

describe("ReadingPage", () => {
  it("shows the newest texts first and loads more on request", async () => {
    await renderFeed("/");

    expect(document.title).toBe("Henry Galletto | Literatura");
    expect(feedTitles()).toEqual([
      "Aenean sidera",
      "Cras caelestia",
      "Malesuada cursus",
      "Lectus integer",
      "Brevitas",
    ]);

    await click("Mostrar mais textos");

    await waitFor(() => expect(feedTitles()).toHaveLength(10));
    expect(screen.getByRole("article", { name: "Duis elementum" })).toBe(
      document.activeElement,
    );
    expect(
      screen.getByRole("button", { name: "Mostrar mais textos" }),
    ).toBeTruthy();
  });

  it("loads more texts when the end of the feed comes near", async () => {
    await renderFeed("/");

    await act(async () => revealSentinel());

    await waitFor(() => expect(feedTitles()).toHaveLength(10));
    expect(document.activeElement).toBe(document.body);
  });

  it("renders complete texts with their marginal notes", async () => {
    await renderFeed("/");
    await act(async () => revealSentinel());
    await waitFor(() => expect(feedTitles()).toHaveLength(10));

    const prose = screen.getByRole("article", {
      name: "Aenean sidera",
    });
    expect(within(prose).getByText("18 dez. 2026")).toBeTruthy();
    expect(within(prose).getByText("Prosa")).toBeTruthy();
    expect(within(prose).getByText(/Senectus ridiculus/).tagName).toBe("P");

    const poem = screen.getByRole("article", { name: "Cras caelestia" });
    expect(within(poem).getByText("nov. 2026")).toBeTruthy();
    expect(
      [...poem.querySelectorAll(".verse")].map((verse) => verse.textContent),
    ).toContain("    pluviae per silentia");

    const parts = screen.getByRole("article", { name: "Duis elementum" });
    expect(within(parts).getByRole("separator")).toBeTruthy();
  });

  it("shows only the beginning of long texts", async () => {
    await renderFeed("/");

    const article = screen.getByRole("article", { name: "Malesuada cursus" });
    expect(
      within(article).getByRole("heading", { level: 3, name: "I. Porta" }),
    ).toBeTruthy();
    expect(within(article).getByText(/\bitinera\b/)).toBeTruthy();
    expect(within(article).queryByText(/\bvestigia\b/)).toBeNull();
    expect(
      within(article)
        .getByRole("link", { name: "Continuar a leitura" })
        .getAttribute("href"),
    ).toBe("/textos/malesuada-cursus");
    expect(within(article).getByText("30 min de leitura")).toBeTruthy();
  });

  it("keeps the selected order in the address", async () => {
    const { router } = await renderFeed("/");

    await chooseOrder("Título de A a Z");

    expect(router.state.location.search).toBe("?ordem=a-z");
    await waitFor(() =>
      expect(feedTitles()).toEqual([
        "Aenean sidera",
        "Aptent per conubia",
        "Blandit faucibus",
        "Brevitas",
        "Consectetur adipiscing elit",
      ]),
    );

    await chooseOrder("Mais recentes");
    expect(router.state.location.search).toBe("");
  });

  it("keeps a random order when returning and reshuffles on request", async () => {
    const { texts } = await loadCollection();
    const { router } = await renderFeed("/?ordem=acaso");
    const storedSeed = (): number =>
      JSON.parse(
        sessionStorage.getItem(`feed-seed:${router.state.location.key}`)!,
      );
    const titlesFor = (seed: number, count: number) =>
      sortTexts(texts, "random", "pt-BR", seed)
        .slice(0, count)
        .map((text) => text.title);
    const seed = storedSeed();

    await waitFor(() => expect(feedTitles()).toEqual(titlesFor(seed, 5)));

    await click("Mostrar mais textos");
    await waitFor(() => expect(feedTitles()).toHaveLength(10));
    await act(() => router.navigate("/textos/brevitas"));
    await screen.findByRole("heading", { level: 1, name: "Brevitas" });
    await act(() => router.navigate(-1));

    expect(storedSeed()).toBe(seed);
    await waitFor(() => expect(feedTitles()).toEqual(titlesFor(seed, 10)));

    await click("Sortear de novo");

    expect(storedSeed()).not.toBe(seed);
    await waitFor(() =>
      expect(feedTitles()).toEqual(titlesFor(storedSeed(), 5)),
    );
  });
});
