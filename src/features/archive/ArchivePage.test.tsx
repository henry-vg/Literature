import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoute } from "../../renderRoute";

async function renderArchive(path: string) {
  const rendered = renderRoute(path);
  await screen.findByRole("status");
  return rendered;
}

function resultTitles() {
  return within(screen.getByRole("list"))
    .getAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent);
}

function marks() {
  return [...document.querySelectorAll("mark")].map((mark) => mark.textContent);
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

describe("ArchivePage", () => {
  it("lists texts with their dates, titles and first lines", async () => {
    await renderArchive("/arquivo");

    expect(document.title).toBe("Henry Galletto | Literatura");
    expect(screen.getByRole("status").textContent).toBe("30 textos");
    const [first] = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(within(first).getByText("18 dez. 2026")).toBeTruthy();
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
    const { router } = await renderArchive("/arquivo");

    await search("AÉNEAN sidera");

    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe("1 texto"),
    );
    expect(resultTitles()).toEqual(["Aenean sidera"]);
    expect(marks()).toEqual(["Aenean", "sidera"]);
    expect(new URLSearchParams(router.state.location.search).get("busca")).toBe(
      "AÉNEAN sidera",
    );
  });

  it("shows the passage where the content matches", async () => {
    await renderArchive("/arquivo?em=conteudo");

    await search("ignibus");

    await waitFor(() => expect(resultTitles()).toEqual(["Malesuada cursus"]));
    const excerpt = within(screen.getByRole("list")).getByText("ignibus", {
      selector: "mark",
    }).parentElement!;
    expect(excerpt.textContent).toMatch(/^…/);
  });

  it("keeps at least one search field checked", async () => {
    const { router } = await renderArchive("/arquivo");
    expect(checkedFields()).toEqual(["Título", "Conteúdo"]);

    await toggleField("Conteúdo");
    expect(checkedFields()).toEqual(["Título"]);
    expect(router.state.location.search).toBe("?em=titulo");

    await toggleField("Título");
    expect(checkedFields()).toEqual(["Conteúdo"]);
    expect(router.state.location.search).toBe("?em=conteudo");

    await toggleField("Título");
    expect(checkedFields()).toEqual(["Título", "Conteúdo"]);
    expect(router.state.location.search).toBe("");
  });

  it("restricts the search field and clears an empty search", async () => {
    const { router } = await renderArchive("/arquivo");

    await toggleField("Conteúdo");
    await search("pluviae");

    expect(router.state.location.search).toBe("?em=titulo&busca=pluviae");
    await screen.findByText("Nenhum texto encontrado.");
    expect(screen.queryByRole("list")).toBeNull();

    await toggleField("Título");
    await waitFor(() => expect(resultTitles()).toEqual(["Cras caelestia"]));

    await search("pluviae inexistentes");
    const clear = await screen.findByRole("button", { name: "Limpar a busca" });
    await act(async () => {
      fireEvent.click(clear);
    });

    const searchbox = screen.getByRole("searchbox", {
      name: "Buscar nos textos",
    });
    expect(document.activeElement).toBe(searchbox);
    expect((searchbox as HTMLInputElement).value).toBe("");
    expect(checkedFields()).toEqual(["Título", "Conteúdo"]);
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe("30 textos"),
    );
    expect(router.state.location.search).toBe("");
  });

  it("filters by year and sorts the results", async () => {
    const { router } = await renderArchive("/arquivo");

    await choose("Ano de publicação", "2024");
    expect(resultTitles()).toEqual(["Brevitas", "Duis elementum"]);

    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Ordenação" }));
    expect(screen.queryByRole("option", { name: "Ao acaso" })).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole("option", { name: "Mais antigos" }));
    });

    expect(resultTitles()).toEqual(["Duis elementum", "Brevitas"]);
    expect(router.state.location.search).toBe("?ano=2024&ordem=antigos");
  });

  it("filters by text type", async () => {
    const { router } = await renderArchive("/arquivo");

    await choose("Tipo de texto", "Poema");

    expect(screen.getByRole("status").textContent).toBe("13 textos");
    expect(resultTitles().slice(0, 2)).toEqual([
      "Cras caelestia",
      "Duis elementum",
    ]);
    expect(resultTitles()).not.toContain("Aenean sidera");
    expect(router.state.location.search).toBe("?tipo=poema");

    await choose("Tipo de texto", "Qualquer tipo");
    expect(screen.getByRole("status").textContent).toBe("30 textos");
    expect(router.state.location.search).toBe("");
  });

  it("restores the search from the address", async () => {
    await renderArchive("/arquivo?busca=zelus&em=titulo&ano=2023&tipo=prosa");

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
    expect(resultTitles()).toEqual(["Zelus"]);
  });
});
