import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

function feedTitles(page: Page) {
  return page.getByRole("article").getByRole("heading", { level: 2 });
}

test("reads the feed and loads the remaining texts while scrolling", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Henry Galletto | Literatura");
  await expect(feedTitles(page).first()).toHaveText("Aenean sidera");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  const titles = feedTitles(page);
  for (const count of [10, 15, 20, 25, 30]) {
    await page.evaluate(() =>
      window.scrollTo(0, document.documentElement.scrollHeight),
    );
    await expect.poll(() => titles.count()).toBeGreaterThanOrEqual(count);
  }
  await expect(
    page.getByRole("button", { name: "Mostrar mais textos" }),
  ).toHaveCount(0);
});

test("returns to the same place after continuing a long text", async ({
  page,
}) => {
  await page.goto("/");
  const article = page.getByRole("article", { name: "Malesuada cursus" });

  await article.getByRole("link", { name: "Continuar a leitura" }).click();
  await expect(page).toHaveURL(/\/textos\/malesuada-cursus$/);
  await expect(page.getByRole("main")).toBeFocused();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Malesuada cursus",
  );

  await page.goBack();
  await expect(
    article.getByRole("link", { name: "Continuar a leitura" }),
  ).toBeInViewport();
});

test("filters the feed by type and keeps its order and URL", async ({
  page,
}) => {
  await page.goto("/");
  const type = page.getByRole("combobox", { name: "Tipo de texto" });
  await expect(type).toHaveText("Qualquer tipo");

  await type.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("option")).toHaveText([
    "Qualquer tipo",
    "Prosa",
    "Poema",
  ]);
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\?tipo=poema$/);
  await expect(type).toBeFocused();
  await expect(feedTitles(page).first()).toHaveText("Cras caelestia");
  await expect(
    page.getByRole("article").getByText("Prosa", { exact: true }),
  ).toHaveCount(0);

  await page.getByRole("combobox", { name: /Ordenar por/ }).click();
  await page.getByRole("option", { name: "Título de A a Z" }).click();
  await expect(page).toHaveURL(/\?tipo=poema&ordem=a-z$/);
  await expect(feedTitles(page).first()).toHaveText("Aptent per conubia");

  await page.reload();
  await expect(type).toHaveText("Poema");
  await expect(feedTitles(page).first()).toHaveText("Aptent per conubia");

  await page.getByRole("link", { name: "Aptent per conubia" }).click();
  await expect(page).toHaveURL(/\/textos\/aptent-per-conubia$/);
  await page.goBack();
  await expect(page).toHaveURL(/\?tipo=poema&ordem=a-z$/);
  await expect(type).toHaveText("Poema");
  await expect(feedTitles(page).first()).toHaveText("Aptent per conubia");

  await type.click();
  await page.getByRole("option", { name: "Qualquer tipo" }).click();
  await expect(page).toHaveURL(/\?ordem=a-z$/);
  await expect(feedTitles(page).first()).toHaveText("Aenean sidera");
});

test("keeps a random order after reloading and returning", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: /Ordenar por/ }).click();
  await page.getByRole("option", { name: "Ao acaso" }).click();
  await expect(page).toHaveURL(/\?ordem=acaso$/);
  await expect(
    page.getByRole("button", { name: "Sortear de novo" }),
  ).toBeVisible();
  const order = await feedTitles(page).allTextContents();

  await page.reload();
  await expect(feedTitles(page)).toHaveText(order);

  await page.getByRole("link", { name: "Arquivo" }).click();
  await expect(page).toHaveURL(/\/arquivo$/);

  await page.goBack();
  await expect(page).toHaveURL(/\?ordem=acaso$/);
  await expect(feedTitles(page)).toHaveText(order);
});

test.describe("mobile", () => {
  test.use({
    viewport: { width: 320, height: 740 },
    isMobile: true,
    hasTouch: true,
  });

  test("keeps the navigation compact and the text within the screen", async ({
    page,
  }) => {
    await page.goto("/");
    const navigation = page.getByRole("navigation", { name: "Principal" });

    const brand = page.getByRole("link", { name: "Henry Galletto Literatura" });
    await expect(brand.locator(".brand-mark")).toBeInViewport();
    await expect(
      navigation.getByRole("link", { name: "Leitura" }),
    ).toBeInViewport();
    await expect(
      navigation.getByRole("link", { name: "Arquivo" }),
    ).toBeInViewport();
    const toggle = page.getByRole("button", { name: /Modo (claro|escuro)/ });
    expect((await toggle.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

    await page.evaluate(() => window.scrollTo(0, 800));
    const backToTop = page.getByRole("button", { name: "Voltar ao topo" });
    await expect(backToTop).toBeInViewport();
    expect(await backToTop.boundingBox()).toMatchObject({
      width: 44,
      height: 44,
    });
  });
});
