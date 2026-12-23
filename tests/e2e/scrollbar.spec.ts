import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 1024, height: 850 },
  launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] },
});

test("keeps the layout width when scrolling becomes available", async ({
  page,
}) => {
  await page.goto("/?view=index&search=unmatched-query");
  await expect(page.getByRole("status")).toHaveText("0 textos");
  const header = page.locator(".masthead");
  const width = (await header.boundingBox())?.width;

  await page.getByRole("searchbox").fill("");
  await expect(page.getByRole("status")).toHaveText("30 textos");
  expect((await header.boundingBox())?.width).toBe(width);

  await page.getByRole("combobox", { name: "Ordenação" }).click();
  await expect(page.getByRole("listbox")).toBeVisible();
  expect((await header.boundingBox())?.width).toBe(width);
});
