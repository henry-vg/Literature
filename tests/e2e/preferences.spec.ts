import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("follows the system until an explicit appearance is selected", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const appearance = page.getByRole("combobox", { name: /Appearance/ });
  const root = page.locator("html");
  const themeColor = page.locator('meta[name="theme-color"]');
  await expect(appearance).toHaveAccessibleName(/System/);
  await expect(root).toHaveCSS("color-scheme", "dark");
  const darkColor = await themeColor.getAttribute("content");

  await page.emulateMedia({ colorScheme: "light" });
  await expect(root).toHaveCSS("color-scheme", "light");
  await expect(themeColor).not.toHaveAttribute("content", darkColor!);

  await appearance.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("option", { name: "System", selected: true }),
  ).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(appearance).toBeFocused();
  await expect(appearance).toHaveAccessibleName(/Dark/);
  await expect(root).toHaveCSS("color-scheme", "dark");
  await page.reload();
  await expect(appearance).toHaveAccessibleName(/Dark/);
  await expect(themeColor).toHaveAttribute("content", darkColor!);

  await appearance.click();
  await page.getByRole("option", { name: "Light" }).click();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveCSS("color-scheme", "light");
  await page.reload();
  await expect(root).toHaveCSS("color-scheme", "light");
  await expect(appearance).toHaveAccessibleName(/Light/);

  await appearance.click();
  await page.getByRole("option", { name: "System" }).click();
  await expect(root).toHaveCSS("color-scheme", "dark");
  await page.reload();
  await expect(appearance).toHaveAccessibleName(/System/);
  await page.emulateMedia({ colorScheme: "light" });
  await expect(root).toHaveCSS("color-scheme", "light");
});

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} preferences on mobile`, () => {
    test.use({
      locale: "pt-BR",
      viewport: { width: 320, height: 740 },
      isMobile: true,
      hasTouch: true,
      colorScheme,
    });

    test("keeps both lists accessible and restores focus after dismissal or selection", async ({
      page,
    }) => {
      await page.goto("/");
      await expect(page.getByRole("listitem")).toHaveCount(2);
      const appearance = page.getByRole("combobox", { name: /Aparência/ });
      const language = page.getByRole("combobox", { name: /Idioma/ });
      for (const control of [appearance, language]) {
        await expect(control).toBeInViewport();
        expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(
          44,
        );
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBe(320);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

      await appearance.tap();
      await expect(
        page.getByRole("option", { name: "Sistema", selected: true }),
      ).toBeInViewport();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.keyboard.press("Escape");
      await expect(appearance).toBeFocused();

      await language.tap();
      await expect(
        page.getByRole("option", {
          name: "Português (Brasil)",
          selected: true,
        }),
      ).toBeInViewport();
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.getByRole("option", { name: "English" }).tap();
      await expect(
        page.getByRole("combobox", { name: /Language.*English/ }),
      ).toBeFocused();
      await expect(
        page.getByRole("combobox", { name: /Appearance.*System/ }),
      ).toBeVisible();
    });
  });
}
