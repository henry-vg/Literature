import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { searchDataPath } from "../../src/paths";

function feedTitles(page: Page) {
  return page.getByRole("article").getByRole("heading", { level: 2 });
}

function indexTitles(page: Page) {
  return page.getByRole("list").getByRole("heading", { level: 2 });
}

function views(page: Page) {
  return page.getByRole("navigation", { name: "Visualização" });
}

function feedLayout(page: Page) {
  return page.locator(".feed .entry").evaluateAll((entries) =>
    entries.map((entry) => {
      const title = entry.querySelector("h2")!.textContent;
      const continues = entry.querySelector(".entry-continue") !== null;
      const body = entry.querySelector<HTMLElement>(".entry-body");
      if (!body) return { title, continues, passage: true };

      const lineHeight = parseFloat(getComputedStyle(body).lineHeight);
      const clip = body.getBoundingClientRect();
      const content = body.firstElementChild!.getBoundingClientRect();
      let cutLines = 0;
      const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(walker.currentNode);
        for (const line of range.getClientRects()) {
          if (line.top < clip.bottom - 0.5 && line.bottom > clip.bottom + 0.5) {
            cutLines++;
          }
        }
      }
      return {
        title,
        continues,
        passage: false,
        lines: clip.height / lineHeight,
        clipped: content.height > clip.height + 0.5,
        omitted: entry.querySelector(".entry-omission")?.textContent === "[…]",
        cutLines,
        maxHeight: body.style.maxHeight,
      };
    }),
  );
}

async function expectWholeLinesWithinLimit(page: Page) {
  for (const entry of await feedLayout(page)) {
    expect(entry.lines, entry.title!).toBeLessThanOrEqual(24.02);
    expect(entry.cutLines, entry.title!).toBe(0);
    expect(entry.continues, entry.title!).toBe(entry.clipped);
    expect(entry.omitted, entry.title!).toBe(entry.clipped);
  }
}

async function loadFeed(page: Page, path = "/") {
  await page.goto(path);
  await expect(page.getByRole("button", { name: /Modo/ })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

function entryOf(page: Page, title: string) {
  return page.getByRole("article", { name: title });
}

test("reads the feed and loads the remaining texts while scrolling", async ({
  page,
}) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Henry Galletto | Literatura");
  await expect(
    views(page).getByRole("link", { name: "Leitura" }),
  ).toHaveAttribute("aria-current", "page");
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
  await loadFeed(page);
  await page.addStyleTag({ content: "* { overflow-anchor: none; }" });
  const link = entryOf(page, "Malesuada cursus").getByRole("link", {
    name: "Continuar a leitura",
  });
  await link.scrollIntoViewIfNeeded();
  const { y } = (await link.boundingBox())!;

  await link.click();
  await expect(page).toHaveURL(/\/texts\/malesuada-cursus$/);
  await expect(page.getByRole("main")).toBeFocused();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Malesuada cursus",
  );

  await page.goBack();
  await expect(link).toBeInViewport();
  expect(Math.abs((await link.boundingBox())!.y - y)).toBeLessThanOrEqual(1);
});

test("shows each text whole or up to its last whole line within the limit", async ({
  page,
}) => {
  await loadFeed(page);

  await expectWholeLinesWithinLimit(page);
  const layout = await feedLayout(page);
  expect(layout.find((entry) => entry.title === "Aenean sidera")).toMatchObject(
    { clipped: false, continues: false },
  );
  expect(
    layout.find((entry) => entry.title === "Malesuada cursus"),
  ).toMatchObject({ clipped: true, continues: true });
});

test("cuts the texts again when the width changes", async ({ page }) => {
  await loadFeed(page);
  const continueLink = entryOf(page, "Lectus integer").getByRole("link", {
    name: "Continuar a leitura",
  });
  await expect(continueLink).toHaveCount(0);

  const fresh = await page.context().newPage();
  await fresh.setViewportSize({ width: 390, height: 844 });
  await loadFeed(fresh);
  const narrow = await feedLayout(fresh);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(continueLink).toBeVisible();
  await expect.poll(() => feedLayout(page)).toEqual(narrow);
  await expectWholeLinesWithinLimit(page);

  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(continueLink).toHaveCount(0);
});

test("cuts the texts again once the fonts load", async ({ page }) => {
  let release = () => {};
  const fonts = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/*.woff2", async (route) => {
    await fonts;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByRole("button", { name: /Modo/ })).toBeVisible();
  await expectWholeLinesWithinLimit(page);
  const fallback = await feedLayout(page);

  release();
  await page.evaluate(() => document.fonts.ready);
  const fresh = await page.context().newPage();
  await loadFeed(fresh);
  const loaded = await feedLayout(fresh);
  expect(loaded).not.toEqual(fallback);
  await expect.poll(() => feedLayout(page)).toEqual(loaded);
  await expectWholeLinesWithinLimit(page);
});

test("shows the passage of a match below the visible lines", async ({
  page,
}) => {
  await loadFeed(page, "/?search=itinera");
  const article = entryOf(page, "Malesuada cursus");
  await expect(article.locator(".entry-body mark").first()).toHaveText(
    "itinera",
  );
  await expectWholeLinesWithinLimit(page);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(article.locator(".entry-passage mark").first()).toHaveText(
    "itinera",
  );
  await expect(article.locator(".entry-body")).toHaveCount(0);

  await loadFeed(page, "/?search=vestigia");
  await expect(article.locator(".entry-passage mark").first()).toHaveText(
    "vestigia",
  );
  await expect(
    article.getByRole("link", { name: "Continuar a leitura" }),
  ).toBeVisible();
});

test("limits index excerpts to two rendered lines", async ({ page }) => {
  await loadFeed(page, "/?view=index");
  await expect(indexTitles(page).first()).toHaveText("Aenean sidera");

  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const excerpts = await page.locator(".index-excerpt").evaluateAll((nodes) =>
      nodes.map((node) => ({
        lines:
          node.getBoundingClientRect().height /
          parseFloat(getComputedStyle(node).lineHeight),
        clipped: node.scrollHeight > node.clientHeight + 1,
      })),
    );
    expect(excerpts.length).toBeGreaterThan(0);
    for (const excerpt of excerpts)
      expect(excerpt.lines).toBeLessThanOrEqual(2.02);
    expect(
      excerpts.some((excerpt) => excerpt.clipped && excerpt.lines > 1.98),
    ).toBe(true);
  }
});

test("switches views keeping the search and filters after reloading", async ({
  page,
}) => {
  await page.goto("/");
  await views(page).getByRole("link", { name: "Índice" }).click();
  await expect(page).toHaveURL(/\/\?view=index$/);
  await expect(page.getByRole("status")).toHaveText("30 textos");

  await page
    .getByRole("searchbox", { name: "Buscar nos textos" })
    .fill("silentia per pluviae");
  await expect(page.getByText("Nenhum texto encontrado.")).toBeVisible();
  await expect(page.locator("mark")).toHaveCount(0);

  await page.getByRole("searchbox").fill("PLÚVIAE per sile");
  await expect(page.getByRole("status")).toHaveText("1 texto");
  await expect(page.locator("mark")).toHaveText(["pluviae per silentia"]);

  await page.getByRole("searchbox").fill("PLÚVIAE per silentia");
  await expect(page.getByRole("status")).toHaveText("1 texto");
  await expect(page.locator("mark")).toHaveText(["pluviae per silentia"]);

  await views(page).getByRole("link", { name: "Leitura" }).click();
  await expect(page).toHaveURL(/\/\?search=PL%C3%9AVIAE\+per\+silentia$/);
  await expect(page.getByRole("status")).toHaveText("1 texto");
  await expect(feedTitles(page)).toHaveText(["Cras caelestia"]);
  await expect(page.locator("mark")).toHaveText(["pluviae per silentia"]);
  await expect(page.getByRole("searchbox")).toHaveValue("PLÚVIAE per silentia");

  await views(page).getByRole("link", { name: "Índice" }).click();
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
  await expect(page).toHaveURL(/\/\?view=index&year=2024&field=title$/);

  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Título" })).toBeChecked();
  await expect(
    page.getByRole("checkbox", { name: "Conteúdo" }),
  ).not.toBeChecked();
  await expect(
    page.getByRole("combobox", { name: "Ano de publicação" }),
  ).toHaveText("2024");
  await expect(indexTitles(page)).toHaveText(["Brevitas", "Duis elementum"]);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test("opens a text from the index and returns to the same search", async ({
  page,
}) => {
  await page.goto("/?view=index&search=ignib");

  await page.getByRole("link", { name: "Malesuada cursus" }).click();
  await expect(page).toHaveURL(/\/texts\/malesuada-cursus$/);
  await expect(page).toHaveTitle("Malesuada cursus | Henry Galletto");

  await page.goBack();
  await expect(page.getByRole("searchbox")).toHaveValue("ignib");
  await expect(indexTitles(page)).toHaveText(["Malesuada cursus"]);
  await expect(page.locator("mark").first()).toHaveText("ignibus");
});

test("keeps the loading bar at the top while scrolling during a search", async ({
  page,
}) => {
  let release = () => {};
  const delayed = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(`**${searchDataPath}`, async (route) => {
    await delayed;
    await route.continue();
  });
  await page.goto("/?view=index");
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
  await expect(page).toHaveURL(/\?type=poem$/);
  await expect(type).toBeFocused();
  await expect(page.getByRole("status")).toHaveText("13 textos");
  await expect(feedTitles(page).first()).toHaveText("Cras caelestia");
  await expect(
    page.getByRole("article").getByText("Prosa", { exact: true }),
  ).toHaveCount(0);

  await page.getByRole("combobox", { name: "Ordenação" }).click();
  await page.getByRole("option", { name: "Título de A a Z" }).click();
  await expect(page).toHaveURL(/\?type=poem&order=a-z$/);
  await expect(feedTitles(page).first()).toHaveText("Aptent per conubia");

  await page.reload();
  await expect(type).toHaveText("Poema");
  await expect(feedTitles(page).first()).toHaveText("Aptent per conubia");

  await page.getByRole("link", { name: "Aptent per conubia" }).click();
  await expect(page).toHaveURL(/\/texts\/aptent-per-conubia$/);
  await page.goBack();
  await expect(page).toHaveURL(/\?type=poem&order=a-z$/);
  await expect(type).toHaveText("Poema");
  await expect(feedTitles(page).first()).toHaveText("Aptent per conubia");

  await type.click();
  await page.getByRole("option", { name: "Qualquer tipo" }).click();
  await expect(page).toHaveURL(/\?order=a-z$/);
  await expect(feedTitles(page).first()).toHaveText("Aenean sidera");
});

test("keeps a random order after reloading, refining, switching views and returning", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("combobox", { name: "Ordenação" }).click();
  await page.getByRole("option", { name: "Ao acaso" }).click();
  await expect(page).toHaveURL(/\?order=random$/);
  await expect(
    page.getByRole("button", { name: "Sortear de novo" }),
  ).toBeVisible();
  const order = await feedTitles(page).allTextContents();

  await page.reload();
  await expect(feedTitles(page)).toHaveText(order);

  const type = page.getByRole("combobox", { name: "Tipo de texto" });
  await type.click();
  await page.getByRole("option", { name: "Prosa" }).click();
  await expect(page).toHaveURL(/\?order=random&type=prose$/);
  await type.click();
  await page.getByRole("option", { name: "Qualquer tipo" }).click();
  await expect(page).toHaveURL(/\?order=random$/);
  await expect(feedTitles(page)).toHaveText(order);

  await views(page).getByRole("link", { name: "Índice" }).click();
  await expect(indexTitles(page).first()).toHaveText(order[0]);
  expect((await indexTitles(page).allTextContents()).slice(0, 5)).toEqual(
    order,
  );

  await page.getByRole("link", { name: order[1] }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(order[1]);
  await page.goBack();
  await expect(page).toHaveURL(/\?order=random&view=index$/);
  expect((await indexTitles(page).allTextContents()).slice(0, 5)).toEqual(
    order,
  );

  await page.getByRole("button", { name: "Sortear de novo" }).click();
  await expect
    .poll(async () => (await indexTitles(page).allTextContents()).slice(0, 5))
    .not.toEqual(order);
});

test("hydrates any view of the collection without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await page.goto("/?view=index&order=random&search=lorem");
  await expect(
    views(page).getByRole("link", { name: "Índice" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(indexTitles(page).first()).toBeVisible();

  await page.goto("/?type=poem");
  await expect(feedTitles(page).first()).toHaveText("Cras caelestia");
  expect(errors).toEqual([]);
});

test("removes the former archive address", async ({ page }) => {
  await page.goto("/arquivo");

  await expect(
    page.getByRole("heading", { level: 1, name: "Página não encontrada" }),
  ).toBeVisible();
  await expect(page).toHaveTitle("Página não encontrada | Henry Galletto");
});

test.describe("before hydration", () => {
  test.use({ javaScriptEnabled: false });

  test("serves the opening of the reading view and its controls", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page).toHaveTitle("Henry Galletto | Literatura");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      "Literatura, por Henry Galletto.",
    );
    await expect(feedTitles(page)).toHaveText([
      "Aenean sidera",
      "Cras caelestia",
      "Malesuada cursus",
      "Lectus integer",
      "Brevitas",
    ]);
    await expect(
      page
        .getByRole("article", { name: "Malesuada cursus" })
        .getByRole("link", { name: "Continuar a leitura" }),
    ).toBeVisible();
    const malesuada = (await feedLayout(page)).find(
      (entry) => entry.title === "Malesuada cursus",
    );
    expect(malesuada?.clipped).toBe(true);
    expect(malesuada?.lines).toBeCloseTo(24, 1);
    await expect(
      page.getByRole("searchbox", { name: "Buscar nos textos" }),
    ).toBeVisible();
    await expect(
      views(page).getByRole("link", { name: "Índice" }),
    ).toHaveAttribute("href", "/?view=index");
  });
});

test.describe("mobile", () => {
  test.use({
    viewport: { width: 320, height: 740 },
    isMobile: true,
    hasTouch: true,
  });

  test("keeps the controls compact and the text within the screen", async ({
    page,
  }) => {
    await page.goto("/");

    const brand = page.getByRole("link", { name: "Henry Galletto Literatura" });
    await expect(brand.locator(".brand-mark")).toBeInViewport();
    await expect(
      views(page).getByRole("link", { name: "Leitura" }),
    ).toBeInViewport();
    await expect(
      views(page).getByRole("link", { name: "Índice" }),
    ).toBeInViewport();
    await expect(
      page.getByRole("combobox", { name: "Ordenação" }),
    ).toBeInViewport();
    const toggle = page.getByRole("button", { name: /Modo (claro|escuro)/ });
    expect((await toggle.boundingBox())?.height).toBeGreaterThanOrEqual(44);

    const filters = page.getByRole("button", { name: "Filtros" });
    const type = page.getByRole("combobox", { name: "Tipo de texto" });
    await expect(filters).toHaveAttribute("aria-expanded", "false");
    await expect(type).toBeHidden();
    await filters.click();
    await expect(filters).toHaveAttribute("aria-expanded", "true");
    await expect(type).toBeVisible();
    await expect(page.getByRole("checkbox", { name: "Título" })).toBeVisible();

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await expectWholeLinesWithinLimit(page);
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
