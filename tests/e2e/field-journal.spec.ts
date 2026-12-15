import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const httpUrl = "http://127.0.0.1:4176";

test("loads records from MSW and supports keyboard navigation", async ({
  page,
}) => {
  const recordsResponse = page.waitForResponse("**/api/field-records.json");
  await page.goto("/");

  expect((await recordsResponse).fromServiceWorker()).toBe(true);
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await expect(page.getByRole("status")).toHaveText("2 entries");
  await expect(page.getByText("ATL-021")).toBeVisible();

  await page.getByRole("link", { name: "Read the note" }).focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("article", { name: "Before the tide comes in" }),
  ).toBeFocused();
  await expect(page).toHaveURL(/#note$/);

  await page
    .getByRole("banner")
    .getByRole("link", { name: "Coastal records" })
    .focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("region", { name: "Coastal records" }),
  ).toBeFocused();
  await expect(page).toHaveURL(/#records$/);

  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test.describe("mobile header", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: "pt-BR",
  });

  test("opens the coastal records from the header", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("banner")
      .getByRole("link", { name: "Registros da costa" })
      .tap();

    const records = page.getByRole("region", { name: "Registros da costa" });
    await expect(page).toHaveURL(/#records$/);
    await expect(records).toBeFocused();
    await expect(records.getByRole("heading")).toBeInViewport();
  });
});

test("loads the static HTTP response and retains the selected language", async ({
  page,
}) => {
  const recordsResponse = page.waitForResponse("**/api/field-records.json");
  await page.goto(httpUrl);

  expect((await recordsResponse).fromServiceWorker()).toBe(false);
  await expect(page.getByRole("listitem")).toHaveCount(3);
  await expect(page.getByText("ATL-014")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveTitle("Field Journal");

  await page.getByRole("combobox", { name: /Language/ }).click();
  await page.getByRole("option", { name: "Português (Brasil)" }).click();
  await expect(page.getByRole("status")).toHaveText("3 registros");
  await expect(page.getByText("Promontório")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page).toHaveTitle("Caderno de Campo");

  await page.reload();
  await expect(page.getByRole("combobox", { name: /Idioma/ })).toHaveText("PT");
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");
  await expect(page.getByText("ATL-014")).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test.describe("browser language selection", () => {
  for (const [locale, expectedLanguage] of [
    ["pt-BR", "pt-BR"],
    ["fr-FR", "en"],
  ]) {
    test.describe(locale, () => {
      test.use({ locale });
      test("uses the supported browser language or falls back to English", async ({
        page,
      }) => {
        await page.goto(httpUrl);
        await expect(
          page.getByRole("combobox", { name: /Idioma|Language/ }),
        ).toHaveText(expectedLanguage === "pt-BR" ? "PT" : "EN");
        await expect(page.locator("html")).toHaveAttribute(
          "lang",
          expectedLanguage,
        );
      });
    });
  }
});
