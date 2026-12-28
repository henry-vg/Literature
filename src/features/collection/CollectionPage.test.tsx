import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { createMemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderRoute } from "../../renderRoute";
import type { EntryLocationState } from "../../useEntryState";
import { loadCollection } from "../texts/collection.server";
import { sortTexts } from "./ordering";

type Router = ReturnType<typeof createMemoryRouter>;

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

async function renderCollection(path: string) {
  const rendered = renderRoute(path);
  await screen.findByRole("status");
  return rendered;
}

function feedTitles() {
  return screen
    .getAllByRole("article")
    .map(
      (article) =>
        within(article).getByRole("heading", { level: 2 }).textContent,
    );
}

function indexTitles() {
  return within(screen.getByRole("list"))
    .getAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);
}

function marks(container: HTMLElement = document.body) {
  return [...container.querySelectorAll("mark")].map(
    (mark) => mark.textContent,
  );
}

function searchParams(router: Router) {
  return router.state.location.search;
}

async function search(value: string) {
  await act(async () => {
    fireEvent.change(
      screen.getByRole("searchbox", { name: "Buscar nos textos" }),
      { target: { value } },
    );
  });
}

async function toggleField(name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole("checkbox", { name }));
  });
}

function checkedFields() {
  return within(screen.getByRole("group", { name: "Buscar em" }))
    .getAllByRole("checkbox")
    .filter((checkbox) => (checkbox as HTMLInputElement).checked)
    .map((checkbox) => checkbox.parentElement!.textContent);
}

async function choose(combobox: string, option: string) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: combobox }));
  await act(async () => {
    fireEvent.click(screen.getByRole("option", { name: option }));
  });
}

async function click(role: "button" | "link", name: string) {
  await act(async () => {
    fireEvent.click(screen.getByRole(role, { name }));
  });
}

async function showView(name: "Leitura" | "Índice") {
  await act(async () => {
    fireEvent.click(
      within(
        screen.getByRole("navigation", { name: "Visualização" }),
      ).getByRole("link", { name }),
    );
  });
}

function currentView() {
  return within(screen.getByRole("navigation", { name: "Visualização" }))
    .getAllByRole("link")
    .find((link) => link.getAttribute("aria-current") === "page")?.textContent;
}

describe("CollectionPage", () => {
  describe("reading view", () => {
    it("shows the newest texts first and loads more on request", async () => {
      await renderCollection("/");

      expect(document.title).toBe("Henry Galletto | Literatura");
      expect(currentView()).toBe("Leitura");
      expect(feedTitles()).toEqual([
        "Aenean sidera",
        "Cras caelestia",
        "Malesuada cursus",
        "Lectus integer",
        "Brevitas",
      ]);

      await click("button", "Mostrar mais textos");

      await waitFor(() => expect(feedTitles()).toHaveLength(10));
      expect(screen.getByRole("article", { name: "Duis elementum" })).toBe(
        document.activeElement,
      );
    });

    it("loads more texts when the end of the feed comes near", async () => {
      await renderCollection("/");

      await act(async () => revealSentinel());

      await waitFor(() => expect(feedTitles()).toHaveLength(10));
      expect(document.activeElement).toBe(document.body);
    });

    it("shows short texts whole with their marginal notes", async () => {
      await renderCollection("/");
      await act(async () => revealSentinel());
      await waitFor(() => expect(feedTitles()).toHaveLength(10));

      const prose = screen.getByRole("article", { name: "Aenean sidera" });
      expect(within(prose).getByText("18 dez. 2026")).toBeTruthy();
      expect(within(prose).getByText("Prosa")).toBeTruthy();
      expect(within(prose).getByText(/Senectus ridiculus/).tagName).toBe("P");
      expect(
        within(prose).queryByRole("link", { name: "Continuar a leitura" }),
      ).toBeNull();
      expect(within(prose).queryByText("[…]")).toBeNull();

      const poem = screen.getByRole("article", { name: "Cras caelestia" });
      expect(within(poem).getByText("nov. 2026")).toBeTruthy();
      expect(
        [...poem.querySelectorAll(".verse")].map((verse) => verse.textContent),
      ).toContain("    pluviae per silentia");

      const parts = screen.getByRole("article", { name: "Duis elementum" });
      expect(within(parts).getByRole("separator")).toBeTruthy();
    });

    it("shows only the opening of longer texts", async () => {
      await renderCollection("/");

      const article = screen.getByRole("article", {
        name: "Malesuada cursus",
      });
      expect(
        within(article).getByRole("heading", { level: 3, name: "I. Porta" }),
      ).toBeTruthy();
      expect(within(article).getByText(/\bignibus\b/)).toBeTruthy();
      expect(within(article).queryByText(/\bviatoribus\b/)).toBeNull();
      expect(
        article.querySelector(".text-body p:last-child")!.textContent,
      ).toMatch(/…$/);
      expect(within(article).getByText("[…]")).toBeTruthy();
      expect(
        within(article)
          .getByRole("link", { name: "Continuar a leitura" })
          .getAttribute("href"),
      ).toBe("/texts/malesuada-cursus");
      expect(within(article).getByText("30 min de leitura")).toBeTruthy();
    });

    it("highlights the matches within the opening", async () => {
      await renderCollection("/");

      await search("pluviae");

      await waitFor(() => expect(feedTitles()).toEqual(["Cras caelestia"]));
      const article = screen.getByRole("article", { name: "Cras caelestia" });
      expect(marks(article)).toEqual(["pluviae"]);
      expect(article.querySelector("mark")!.parentElement!.className).toBe(
        "verse",
      );
      expect(screen.getByRole("status").textContent).toBe("1 texto");
    });

    it("shows the passage of a match beyond the opening", async () => {
      await renderCollection("/");

      await search("viatoribus");

      await waitFor(() => expect(feedTitles()).toEqual(["Malesuada cursus"]));
      const article = screen.getByRole("article", { name: "Malesuada cursus" });
      await waitFor(() => expect(marks(article)).toEqual(["viatoribus"]));
      expect(article.querySelector("mark")!.parentElement!.className).toBe(
        "entry-passage",
      );
      expect(within(article).queryByRole("heading", { level: 3 })).toBeNull();
      expect(
        within(article).getByRole("link", { name: "Continuar a leitura" }),
      ).toBeTruthy();
    });

    it("keeps the selected order in the address", async () => {
      const { router } = await renderCollection("/");

      await choose("Ordenação", "Título de A a Z");

      expect(searchParams(router)).toBe("?order=a-z");
      await waitFor(() =>
        expect(feedTitles()).toEqual([
          "Aenean sidera",
          "Aptent per conubia",
          "Blandit faucibus",
          "Brevitas",
          "Consectetur adipiscing elit",
        ]),
      );

      await choose("Ordenação", "Mais recentes");
      expect(searchParams(router)).toBe("");
    });
  });

  describe("index view", () => {
    it("lists texts with their dates, reading times, titles and first lines", async () => {
      await renderCollection("/?view=index");

      expect(document.title).toBe("Henry Galletto | Literatura");
      expect(currentView()).toBe("Índice");
      expect(screen.getByRole("status").textContent).toBe("30 textos");
      expect(indexTitles()).toHaveLength(20);
      const [first] = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(within(first).getByText("18 dez. 2026")).toBeTruthy();
      expect(within(first).getByText("1 min de leitura")).toBeTruthy();
      expect(
        within(first)
          .getByRole("link", { name: "Aenean sidera" })
          .getAttribute("href"),
      ).toBe("/texts/aenean-sidera");
      expect(
        within(first).getByText(
          "Lorem ipsum dolor sit amet, consectetuer adipiscing elit.",
        ),
      ).toBeTruthy();
    });

    it("searches regardless of accents and highlights the matches", async () => {
      const { router } = await renderCollection("/?view=index");

      await search("AÉNEAN sidera");

      await waitFor(() =>
        expect(screen.getByRole("status").textContent).toBe("1 texto"),
      );
      expect(indexTitles()).toEqual(["Aenean sidera"]);
      expect(marks()).toEqual(["Aenean sidera"]);
      expect(new URLSearchParams(searchParams(router)).get("search")).toBe(
        "AÉNEAN sidera",
      );
    });

    it("shows the phrase on a later page of the text", async () => {
      await renderCollection("/?view=index&field=content");

      await search("peregrinatio massa vehicula");

      await waitFor(() => expect(indexTitles()).toEqual(["Malesuada cursus"]));
      await waitFor(() =>
        expect(marks()).toEqual(["peregrinatio massa vehicula"]),
      );
      expect(
        document.querySelector("mark")!.parentElement!.textContent,
      ).toMatch(/^…/);
    });

    it("restricts the search field and clears an empty search", async () => {
      const { router } = await renderCollection("/?view=index");

      await toggleField("Conteúdo");
      await search("pluviae");

      expect(searchParams(router)).toBe(
        "?view=index&field=title&search=pluviae",
      );
      await screen.findByText("Nenhum texto encontrado.");
      expect(screen.queryByRole("list")).toBeNull();

      await toggleField("Título");
      await waitFor(() => expect(indexTitles()).toEqual(["Cras caelestia"]));

      await search("pluviae inexistentes");
      await screen.findByRole("button", { name: "Limpar a busca" });
      await click("button", "Limpar a busca");

      const searchbox = screen.getByRole("searchbox", {
        name: "Buscar nos textos",
      });
      expect(document.activeElement).toBe(searchbox);
      expect((searchbox as HTMLInputElement).value).toBe("");
      expect(checkedFields()).toEqual(["Título", "Conteúdo"]);
      await waitFor(() =>
        expect(screen.getByRole("status").textContent).toBe("30 textos"),
      );
      expect(searchParams(router)).toBe("?view=index");
    });

    it("filters by year and sorts the results", async () => {
      const { router } = await renderCollection("/?view=index");

      await choose("Ano de publicação", "2024");
      expect(indexTitles()).toEqual(["Brevitas", "Duis elementum"]);

      await choose("Ordenação", "Mais antigos");

      expect(indexTitles()).toEqual(["Duis elementum", "Brevitas"]);
      expect(searchParams(router)).toBe("?view=index&year=2024&order=oldest");
    });

    it("filters by text type", async () => {
      const { router } = await renderCollection("/?view=index");

      await choose("Tipo de texto", "Poema");

      expect(screen.getByRole("status").textContent).toBe("13 textos");
      expect(indexTitles().slice(0, 2)).toEqual([
        "Cras caelestia",
        "Duis elementum",
      ]);
      expect(indexTitles()).not.toContain("Aenean sidera");
      expect(searchParams(router)).toBe("?view=index&type=poem");

      await choose("Tipo de texto", "Qualquer tipo");
      expect(screen.getByRole("status").textContent).toBe("30 textos");
      expect(searchParams(router)).toBe("?view=index");
    });

    it("restores the search from the address", async () => {
      await renderCollection(
        "/?view=index&search=zelus&field=title&year=2023&type=prose",
      );

      expect((screen.getByRole("searchbox") as HTMLInputElement).value).toBe(
        "zelus",
      );
      expect(checkedFields()).toEqual(["Título"]);
      expect(
        screen.getByRole("combobox", { name: "Ano de publicação" }).textContent,
      ).toBe("2023");
      expect(
        screen.getByRole("combobox", { name: "Tipo de texto" }).textContent,
      ).toBe("Prosa");
      expect(indexTitles()).toEqual(["Zelus"]);
    });
  });

  describe("shared criteria", () => {
    it("keeps at least one search field checked", async () => {
      const { router } = await renderCollection("/");
      expect(checkedFields()).toEqual(["Título", "Conteúdo"]);

      await toggleField("Conteúdo");
      expect(checkedFields()).toEqual(["Título"]);
      expect(searchParams(router)).toBe("?field=title");

      await toggleField("Título");
      expect(checkedFields()).toEqual(["Conteúdo"]);
      expect(searchParams(router)).toBe("?field=content");

      await toggleField("Título");
      expect(checkedFields()).toEqual(["Título", "Conteúdo"]);
      expect(searchParams(router)).toBe("");
    });

    it("tells how many secondary filters are active", async () => {
      await renderCollection("/?type=poem&field=title");
      const toggle = screen.getByRole("button", { name: "Filtros (2)" });
      expect(toggle.getAttribute("aria-expanded")).toBe("false");
      expect(
        document.getElementById(toggle.getAttribute("aria-controls")!),
      ).toBe(screen.getByRole("group", { name: "Buscar em" }).parentElement);

      await click("button", "Filtros (2)");
      expect(toggle.getAttribute("aria-expanded")).toBe("true");

      await choose("Tipo de texto", "Qualquer tipo");
      expect(screen.getByRole("button", { name: "Filtros (1)" })).toBe(toggle);
    });

    it("switches views keeping the search, filters and order", async () => {
      const { router } = await renderCollection("/?type=poem&order=a-z");
      const feed = feedTitles();
      expect(feed[0]).toBe("Aptent per conubia");

      await showView("Índice");

      expect(currentView()).toBe("Índice");
      expect(searchParams(router)).toBe("?type=poem&order=a-z&view=index");
      expect(router.state.historyAction).toBe("REPLACE");
      expect(screen.getByRole("status").textContent).toBe("13 textos");
      expect(indexTitles().slice(0, feed.length)).toEqual(feed);

      await showView("Leitura");

      expect(currentView()).toBe("Leitura");
      expect(searchParams(router)).toBe("?type=poem&order=a-z");
      expect(feedTitles()).toEqual(feed);
    });

    it("keeps how many texts each view shows when returning", async () => {
      const { router } = await renderCollection("/?view=index");
      await click("button", "Mostrar mais textos");
      await waitFor(() => expect(indexTitles()).toHaveLength(30));

      await showView("Leitura");
      expect(feedTitles()).toHaveLength(5);
      await showView("Índice");
      expect(indexTitles()).toHaveLength(30);

      await act(() => router.navigate("/texts/zelus"));
      await screen.findByRole("heading", { level: 1, name: "Zelus" });
      await act(() => router.navigate(-1));

      await waitFor(() => expect(indexTitles()).toHaveLength(30));
    });

    it("keeps a random order across views and returns, and reshuffles on request", async () => {
      const { texts } = await loadCollection();
      const { router } = await renderCollection("/?order=random");
      const entry = () =>
        (router.state.location.state as EntryLocationState | null)?.entry ??
        router.state.location.key;
      const storedSeed = (): number =>
        JSON.parse(sessionStorage.getItem(`seed:${entry()}`)!);
      const titlesFor = (seed: number, count: number) =>
        sortTexts(texts, "random", "pt-BR", seed)
          .slice(0, count)
          .map((text) => text.title);
      const seed = storedSeed();

      await waitFor(() => expect(feedTitles()).toEqual(titlesFor(seed, 5)));

      await showView("Índice");
      expect(indexTitles()).toEqual(titlesFor(seed, 20));
      await showView("Leitura");
      expect(feedTitles()).toEqual(titlesFor(seed, 5));

      await click("button", "Mostrar mais textos");
      await waitFor(() => expect(feedTitles()).toHaveLength(10));
      await act(() => router.navigate("/texts/brevitas"));
      await screen.findByRole("heading", { level: 1, name: "Brevitas" });
      await act(() => router.navigate(-1));

      expect(storedSeed()).toBe(seed);
      await waitFor(() => expect(feedTitles()).toEqual(titlesFor(seed, 10)));

      await click("button", "Sortear de novo");

      expect(storedSeed()).not.toBe(seed);
      await waitFor(() =>
        expect(feedTitles()).toEqual(titlesFor(storedSeed(), 5)),
      );
    });

    it("keeps the random order while the criteria change", async () => {
      const { texts } = await loadCollection();
      const { router } = await renderCollection("/?order=random");
      const initial = feedTitles();
      const seed = JSON.parse(
        sessionStorage.getItem(`seed:${router.state.location.key}`)!,
      );

      await choose("Tipo de texto", "Poema");
      await waitFor(() =>
        expect(feedTitles()).toEqual(
          sortTexts(
            texts.filter((text) => text.type === "poem"),
            "random",
            "pt-BR",
            seed,
          )
            .slice(0, 5)
            .map((text) => text.title),
        ),
      );

      await choose("Tipo de texto", "Qualquer tipo");
      await waitFor(() => expect(feedTitles()).toEqual(initial));
    });

    it("draws a new random order when it is chosen again", async () => {
      const { router } = await renderCollection("/");
      const storedSeed = () =>
        sessionStorage.getItem(
          `seed:${(router.state.location.state as EntryLocationState).entry}`,
        );

      await choose("Ordenação", "Ao acaso");
      const first = storedSeed();
      await choose("Ordenação", "Mais recentes");
      await choose("Ordenação", "Ao acaso");

      expect(first).not.toBeNull();
      expect(storedSeed()).not.toBe(first);
    });
  });
});
