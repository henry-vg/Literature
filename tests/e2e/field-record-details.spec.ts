import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const httpUrl = "http://127.0.0.1:4176";

test("opens a record with the keyboard and returns focus to the listing", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Coastal records" })
    .click();

  const record = page.getByRole("link", { name: /ATL-021/ });
  await record.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/records\/ATL-021$/);
  await expect(page.getByRole("main")).toBeFocused();
  await expect(page.getByRole("heading", { name: "Headland" })).toBeVisible();
  await expect(page.getByText("ATL-021")).toBeVisible();
  await expect(page).toHaveTitle("Headland · ATL-021 · Field Journal");
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

  await page.getByRole("link", { name: "Back to coastal records" }).click();
  await expect(page).toHaveURL(/\/#records$/);
  await expect(
    page.getByRole("region", { name: "Coastal records" }),
  ).toBeFocused();
  await expect(record).toBeInViewport();
});

test("opens and reloads any static record directly, with localized details", async ({
  page,
}) => {
  await page.goto(`${httpUrl}/records/ATL-013`);
  await expect(page.getByRole("heading", { name: "Tidal pool" })).toBeVisible();
  await page.getByRole("combobox", { name: /Language/ }).click();
  await page.getByRole("option", { name: "Português (Brasil)" }).click();
  await expect(page).toHaveTitle(
    "Piscina de maré · ATL-013 · Caderno de Campo",
  );
  await expect(page.getByText("1,6 km")).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Piscina de maré" }),
  ).toBeVisible();
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /Uma piscina de maré/,
  );

  await page
    .getByRole("link", { name: "Voltar aos registros da costa" })
    .click();
  await expect(page).toHaveTitle("Caderno de Campo");
  await expect(page.locator("head title")).toHaveCount(1);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Uma nota de campo entre terra e mar.",
  );
  await expect(
    page.getByRole("region", { name: "Registros da costa" }),
  ).toBeFocused();
  for (const [id, title] of [
    ["ATL-014", "Promontório"],
    ["ATL-012", "Trilha costeira"],
  ]) {
    await page.getByRole("link", { name: new RegExp(id) }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/#records$/);
  }
});

test.describe("mobile record navigation", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: "pt-BR",
  });

  test("returns to the visible list even when the records reload slowly", async ({
    page,
  }) => {
    await page.goto(`${httpUrl}/records/ATL-014`);
    await expect(
      page.getByRole("heading", { name: "Promontório" }),
    ).toBeVisible();

    let releaseResponse!: () => void;
    const responsePending = new Promise<void>((resolve) => {
      releaseResponse = resolve;
    });
    await page.route(
      "**/api/field-records.json",
      async (route) => {
        await responsePending;
        await route.continue();
      },
      { times: 1 },
    );

    await page
      .getByRole("banner")
      .getByRole("link", { name: "Registros da costa" })
      .tap();
    await expect(page.getByRole("status")).toHaveText("Carregando registros…");
    releaseResponse();

    const record = page.getByRole("link", { name: /ATL-012/ });
    await expect(record).toBeInViewport();
    await record.tap();
    await expect(
      page.getByRole("heading", { name: "Trilha costeira" }),
    ).toBeVisible();
  });
});

test("provides a way back when a record is missing", async ({ page }) => {
  await page.goto(`${httpUrl}/records/UNKNOWN`);
  await expect(
    page.getByRole("heading", { name: "Record not found" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Back to coastal records" }).click();
  await expect(page).toHaveURL(/\/#records$/);
  await expect(
    page.getByRole("heading", { name: "Coastal records" }),
  ).toBeInViewport();
});

test("retries loading a record with an unlisted ID", async ({ page }) => {
  const url = "**/api/field-records.json";
  await page.route(url, (route) =>
    route.fulfill({
      json: [
        {
          id: "CUSTOM-001",
          kind: "headland",
          observedOn: "2026-06-01",
          distanceKm: 2,
        },
      ],
    }),
  );
  await page.route(url, (route) => route.fulfill({ status: 503 }), {
    times: 1,
  });
  await page.goto(`${httpUrl}/records/CUSTOM-001`);
  await expect(page.getByRole("alert")).toHaveText(
    "The records could not be loaded.",
  );
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page).toHaveTitle("Headland · CUSTOM-001 · Field Journal");
  await expect(page.getByText("CUSTOM-001")).toBeVisible();
  await expect(page.getByText(/A headland projects/)).toBeVisible();
});

test("round-trips special characters from the list through a direct detail URL", async ({
  page,
}) => {
  const id = "São João / 50% + ?# & 🐚";
  await page.route("**/api/field-records.json", (route) =>
    route.fulfill({
      json: [
        { id, kind: "tidalPool", observedOn: "2026-06-01", distanceKm: 2 },
      ],
    }),
  );
  await page.goto(httpUrl);
  await page.getByRole("link", { name: /São João/ }).click();
  await expect(page).toHaveURL(`${httpUrl}/records/${encodeURIComponent(id)}`);
  await expect(page.getByRole("heading", { name: "Tidal pool" })).toBeVisible();
  await page.reload();
  await expect(page.getByText(id, { exact: true })).toBeVisible();
  await expect(page).toHaveTitle(`Tidal pool · ${id} · Field Journal`);
});

test("shows an unknown page without fetching records", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto(`${httpUrl}/unknown`);
  await expect(
    page.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
  await expect(page).toHaveTitle("Page not found · Field Journal");
  expect(requests).not.toContain(`${httpUrl}/api/field-records.json`);
  await page.getByRole("link", { name: "Back to home" }).click();
  await expect(page).toHaveURL(`${httpUrl}/`);
  await expect(page.getByRole("main")).toBeFocused();
});
