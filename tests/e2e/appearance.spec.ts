import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("follows the system until the reader chooses an appearance", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const root = page.locator("html");
  const themeColor = page.locator('meta[name="theme-color"]');
  const favicon = page.locator('head link[rel="icon"]:not([media])');

  await expect(root).toHaveCSS("color-scheme", "dark");
  await expect(favicon).toHaveAttribute("href", "/favicon-dark.svg");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(root).toHaveCSS("color-scheme", "light");
  await expect(favicon).toHaveAttribute("href", "/favicon.svg");
  const lightColor = await themeColor.getAttribute("content");

  await page.getByRole("button", { name: "Modo escuro" }).click();
  await expect(root).toHaveCSS("color-scheme", "dark");
  await expect(page.getByRole("button", { name: "Modo claro" })).toBeFocused();
  await expect(themeColor).not.toHaveAttribute("content", lightColor!);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.reload();
  await expect(root).toHaveCSS("color-scheme", "dark");
  await expect(favicon).toHaveAttribute("href", "/favicon-dark.svg");
  await page.goto("/?vista=indice");
  await expect(root).toHaveCSS("color-scheme", "dark");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole("button", { name: "Modo claro" }).click();
  await page.emulateMedia({ colorScheme: "dark" });
  await page.reload();
  await expect(root).toHaveCSS("color-scheme", "light");
  await expect(favicon).toHaveAttribute("href", "/favicon.svg");
});
