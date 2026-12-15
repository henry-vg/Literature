import { screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { renderRoute } from "./renderRoute";

it("explains that an unknown address does not exist", async () => {
  renderRoute("/em-lugar-nenhum");

  expect(
    await screen.findByRole("heading", {
      level: 1,
      name: "Página não encontrada",
    }),
  ).toBeTruthy();
  expect(document.title).toBe("Henry Galletto | Literatura");
  expect(
    screen.getByRole("link", { name: "Voltar à leitura" }).getAttribute("href"),
  ).toBe("/");
});
