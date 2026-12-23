import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("turns the pages of a long text with the keyboard", async ({ page }) => {
  await page.goto("/textos/malesuada-cursus/2");
  await expect(page).toHaveTitle("Malesuada cursus | Henry Galletto");
  await expect(page.getByText("Página 2 de 3")).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "II. Tellus" }),
  ).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  const pages = page.getByRole("navigation", { name: "Páginas do texto" });
  await pages.getByRole("link", { name: "Próxima" }).focus();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/textos\/malesuada-cursus\/3$/);
  await expect(page.getByRole("main")).toBeFocused();
  await expect(
    page.getByRole("heading", { level: 2, name: "III. Finibus" }),
  ).toBeInViewport();
  await expect(pages.getByRole("link", { name: "Próxima" })).toHaveCount(0);
  await expect(pages.getByRole("link", { name: "Página 3" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("returns to the top from anywhere in a text", async ({ page }) => {
  await page.goto("/textos/malesuada-cursus/2");
  const backToTop = page.getByRole("button", { name: "Voltar ao topo" });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(backToTop).toHaveCount(0);

  await page.mouse.wheel(0, 1500);
  await expect(backToTop).toBeInViewport();
  await backToTop.click();

  await expect(page.getByRole("main")).toBeFocused();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(backToTop).toHaveCount(0);
});

test("explains that a missing text does not exist", async ({ page }) => {
  await page.goto("/textos/inexistente");

  await expect(
    page.getByRole("heading", { level: 1, name: "Texto não encontrado" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Procurar nos textos" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page).toHaveTitle("Henry Galletto | Literatura");
});
