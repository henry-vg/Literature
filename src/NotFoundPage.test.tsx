import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { renderRoute } from "./renderRoute";

it.each(["/em-lugar-nenhum", "/arquivo"])(
  "explains that %s does not exist",
  async (path) => {
    renderRoute(path);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Página não encontrada",
      }),
    ).toBeTruthy();
    expect(document.title).toBe("Página não encontrada | Henry Galletto");
    expect(
      screen
        .getByRole("link", { name: "Voltar à leitura" })
        .getAttribute("href"),
    ).toBe("/");
  },
);
