import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("searches the archive and keeps the filters after reloading", async ({
  page,
}) => {
  await page.goto("/arquivo");
  await expect(page).toHaveTitle("Henry Galletto | Literatura");
  await expect(page.getByRole("status")).toHaveText("30 textos");

  await page
    .getByRole("searchbox", { name: "Buscar nos textos" })
    .fill("caelestia");
  await expect(page.getByRole("status")).toHaveText("1 texto");
  await expect(page.locator("mark")).toHaveText(["caelestia"]);

  await page.getByRole("searchbox").fill("");
  await page.getByRole("combobox", { name: "Ano de publicação" }).click();
  await expect(page.getByRole("listbox")).toBeVisible();
  const openMenuAudit = await new AxeBuilder({ page })
    .disableRules(["region"])
    .analyze();
  expect(openMenuAudit.violations).toEqual([]);
  await page.getByRole("option", { name: "2024" }).click();
  await expect(
    page.getByRole("combobox", { name: "Ano de publicação" }),
  ).toBeFocused();
  await expect(page.getByRole("status")).toHaveText("2 textos");

  await page.getByRole("checkbox", { name: "Conteúdo" }).focus();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("checkbox", { name: "Conteúdo" }),
  ).not.toBeChecked();
  await expect(page).toHaveURL(/\/arquivo\?ano=2024&em=titulo$/);

  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Título" })).toBeChecked();
  await expect(
    page.getByRole("checkbox", { name: "Conteúdo" }),
  ).not.toBeChecked();
  await expect(
    page.getByRole("combobox", { name: "Ano de publicação" }),
  ).toHaveText("2024");
  await expect(page.getByRole("list").getByRole("heading")).toHaveText([
    "Brevitas",
    "Duis elementum",
  ]);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("opens a text from the archive and returns to the same search", async ({
  page,
}) => {
  await page.goto("/arquivo?busca=ignibus");

  await page.getByRole("link", { name: "Malesuada cursus" }).click();
  await expect(page).toHaveURL(/\/textos\/malesuada-cursus$/);

  await page.goBack();
  await expect(page.getByRole("searchbox")).toHaveValue("ignibus");
  await expect(page.locator("mark").first()).toHaveText("ignibus");
});

test("keeps the loading bar at the top while scrolling during a search", async ({
  page,
}) => {
  let release = () => {};
  const delayed = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/dados/busca/**", async (route) => {
    await delayed;
    await route.continue();
  });
  await page.goto("/arquivo");
  const loadingBar = page.getByRole("progressbar", { name: "Carregando" });
  await expect(page.getByRole("status")).toHaveText("30 textos");

  await page
    .getByRole("searchbox", { name: "Buscar nos textos" })
    .fill("zelus");

  await expect(loadingBar).toBeVisible();
  await expect(page.getByRole("status")).toHaveText("30 textos");

  await page.evaluate(() => window.scrollTo(0, 700));
  await expect
    .poll(() => page.evaluate(() => window.scrollY))
    .toBeGreaterThan(0);
  await expect(loadingBar).toBeInViewport();
  expect((await loadingBar.boundingBox())?.y).toBe(0);

  release();

  await expect(page.getByRole("status")).toHaveText("1 texto");
  await expect(loadingBar).toHaveCount(0);
});
