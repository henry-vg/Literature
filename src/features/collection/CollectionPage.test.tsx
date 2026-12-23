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
import { openingCharacters } from "./opening";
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

      const poem = screen.getByRole("article", { name: "Cras caelestia" });
      expect(within(poem).getByText("nov. 2026")).toBeTruthy();
      expect(
        [...poem.querySelectorAll(".verse")].map((verse) => verse.textContent),
      ).toContain("    pluviae per silentia");

      const parts = screen.getByRole("article", { name: "Duis elementum" });
      expect(within(parts).getByRole("separator")).toBeTruthy();
    });

    it("shows only the opening of longer texts, paginated or not", async () => {
      await renderCollection("/");

      const paginated = screen.getByRole("article", {
        name: "Malesuada cursus",
      });
      expect(
        within(paginated).getByRole("heading", { level: 3, name: "I. Porta" }),
      ).toBeTruthy();
      expect(within(paginated).getByText(/\bignibus\b/)).toBeTruthy();
      expect(within(paginated).queryByText(/\bitinera\b/)).toBeNull();
      expect(
        within(paginated)
          .getByRole("link", { name: "Continuar a leitura" })
          .getAttribute("href"),
      ).toBe("/textos/malesuada-cursus");
      expect(within(paginated).getByText("30 min de leitura")).toBeTruthy();

      const single = screen.getByRole("article", { name: "Lectus integer" });
      expect(single.querySelectorAll(".text-body p")).toHaveLength(2);
      expect(within(single).queryByText(/^Duis amet ornare/)).toBeNull();
      expect(
        within(single).getByRole("link", { name: "Continuar a leitura" }),
      ).toBeTruthy();
    });

    it("cuts a long first paragraph at the end of a sentence", async () => {
      await renderCollection("/?ano=2009");

      const article = await screen.findByRole("article", {
        name: "Semper ligula",
      });
      const [paragraph] = within(article).getAllByText(/^Lorem ipsum/);
      expect(paragraph.textContent!.length).toBeLessThanOrEqual(
        openingCharacters,
      );
      expect(paragraph.textContent).toMatch(/\.$/);
      expect(
        within(article).getByRole("link", { name: "Continuar a leitura" }),
      ).toBeTruthy();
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

      await search("itinera");

      await waitFor(() => expect(feedTitles()).toEqual(["Malesuada cursus"]));
      const article = screen.getByRole("article", { name: "Malesuada cursus" });
      await waitFor(() => expect(marks(article)).toEqual(["itinera"]));
      expect(article.querySelector("mark")!.parentElement!.textContent).toMatch(
        /^…/,
      );
      expect(within(article).queryByRole("heading", { level: 3 })).toBeNull();
      expect(
        within(article).getByRole("link", { name: "Continuar a leitura" }),
      ).toBeTruthy();
    });

    it("keeps the selected order in the address", async () => {
      const { router } = await renderCollection("/");

      await choose("Ordenação", "Título de A a Z");

      expect(searchParams(router)).toBe("?ordem=a-z");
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
      await renderCollection("/?vista=indice");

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
      ).toBe("/textos/aenean-sidera");
      expect(
        within(first).getByText(
          "Lorem ipsum dolor sit amet, consectetuer adipiscing elit.",
        ),
      ).toBeTruthy();
    });

    it("searches regardless of accents and highlights the matches", async () => {
      const { router } = await renderCollection("/?vista=indice");

      await search("AÉNEAN sidera");

      await waitFor(() =>
        expect(screen.getByRole("status").textContent).toBe("1 texto"),
      );
      expect(indexTitles()).toEqual(["Aenean sidera"]);
      expect(marks()).toEqual(["Aenean", "sidera"]);
      expect(new URLSearchParams(searchParams(router)).get("busca")).toBe(
        "AÉNEAN sidera",
      );
    });

    it("shows the passage where the content matches", async () => {
      await renderCollection("/?vista=indice&em=conteudo");

      await search("itinera");

      await waitFor(() => expect(indexTitles()).toEqual(["Malesuada cursus"]));
      await waitFor(() => expect(marks()).toEqual(["itinera"]));
      expect(
        document.querySelector("mark")!.parentElement!.textContent,
      ).toMatch(/^…/);
    });

    it("restricts the search field and clears an empty search", async () => {
      const { router } = await renderCollection("/?vista=indice");

      await toggleField("Conteúdo");
      await search("pluviae");

      expect(searchParams(router)).toBe(
        "?vista=indice&em=titulo&busca=pluviae",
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
      expect(searchParams(router)).toBe("?vista=indice");
    });

    it("filters by year and sorts the results", async () => {
      const { router } = await renderCollection("/?vista=indice");

      await choose("Ano de publicação", "2024");
      expect(indexTitles()).toEqual(["Brevitas", "Duis elementum"]);

      await choose("Ordenação", "Mais antigos");

      expect(indexTitles()).toEqual(["Duis elementum", "Brevitas"]);
      expect(searchParams(router)).toBe("?vista=indice&ano=2024&ordem=antigos");
    });

    it("filters by text type", async () => {
      const { router } = await renderCollection("/?vista=indice");

      await choose("Tipo de texto", "Poema");

      expect(screen.getByRole("status").textContent).toBe("13 textos");
      expect(indexTitles().slice(0, 2)).toEqual([
        "Cras caelestia",
        "Duis elementum",
      ]);
      expect(indexTitles()).not.toContain("Aenean sidera");
      expect(searchParams(router)).toBe("?vista=indice&tipo=poema");

      await choose("Tipo de texto", "Qualquer tipo");
      expect(screen.getByRole("status").textContent).toBe("30 textos");
      expect(searchParams(router)).toBe("?vista=indice");
    });

    it("restores the search from the address", async () => {
      await renderCollection(
        "/?vista=indice&busca=zelus&em=titulo&ano=2023&tipo=prosa",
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
      expect(searchParams(router)).toBe("?em=titulo");

      await toggleField("Título");
      expect(checkedFields()).toEqual(["Conteúdo"]);
      expect(searchParams(router)).toBe("?em=conteudo");

      await toggleField("Título");
      expect(checkedFields()).toEqual(["Título", "Conteúdo"]);
      expect(searchParams(router)).toBe("");
    });

    it("tells how many secondary filters are active", async () => {
      await renderCollection("/?tipo=poema&em=titulo");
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
      const { router } = await renderCollection("/?tipo=poema&ordem=a-z");
      const feed = feedTitles();
      expect(feed[0]).toBe("Aptent per conubia");

      await showView("Índice");

      expect(currentView()).toBe("Índice");
      expect(searchParams(router)).toBe("?tipo=poema&ordem=a-z&vista=indice");
      expect(router.state.historyAction).toBe("REPLACE");
      expect(screen.getByRole("status").textContent).toBe("13 textos");
      expect(indexTitles().slice(0, feed.length)).toEqual(feed);

      await showView("Leitura");

      expect(currentView()).toBe("Leitura");
      expect(searchParams(router)).toBe("?tipo=poema&ordem=a-z");
      expect(feedTitles()).toEqual(feed);
    });

    it("keeps how many texts each view shows when returning", async () => {
      const { router } = await renderCollection("/?vista=indice");
      await click("button", "Mostrar mais textos");
      await waitFor(() => expect(indexTitles()).toHaveLength(30));

      await showView("Leitura");
      expect(feedTitles()).toHaveLength(5);
      await showView("Índice");
      expect(indexTitles()).toHaveLength(30);

      await act(() => router.navigate("/textos/zelus"));
      await screen.findByRole("heading", { level: 1, name: "Zelus" });
      await act(() => router.navigate(-1));

      await waitFor(() => expect(indexTitles()).toHaveLength(30));
    });

    it("keeps a random order across views and returns, and reshuffles on request", async () => {
      const { texts } = await loadCollection();
      const { router } = await renderCollection("/?ordem=acaso");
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
      await act(() => router.navigate("/textos/brevitas"));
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
      const { router } = await renderCollection("/?ordem=acaso");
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
