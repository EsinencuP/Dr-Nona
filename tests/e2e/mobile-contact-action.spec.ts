import { expect, test, type Page } from "@playwright/test";

async function seedSelection(page: Page, slugs: string[]) {
  await page.addInitScript((value) => {
    localStorage.setItem("drnona-selection", JSON.stringify(value));
  }, slugs);
}

for (const locale of ["ru", "ro"] as const) {
  const prefix = `/${locale}`;
  const label = locale === "ro" ? "Plasează comanda" : "Оформить заказ";

  test(`${locale}: mobile order action appears only after a product is selected`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "chromium-desktop", "Mobile-only action");
    await page.goto(`${prefix}/product/lord-deodorant`);
    const action = page.locator(".mobile-contact-action");
    await expect(page.locator("main h1")).toBeVisible();
    await expect(action).toHaveCount(0);

    await page.locator(".product-select-button").click();
    const link = action.getByRole("link", { name: `${label}: 1` });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", `${prefix}/selection`);
    await expect(action.locator(".mobile-contact-action__count")).toHaveText("1");

    await page.locator(".product-select-button").click();
    await expect(action).toHaveCount(0);
  });

  test(`${locale}: mobile order action floats without an opaque bar and keeps footer links reachable`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "chromium-desktop", "Mobile-only action");
    await seedSelection(page, ["lord-deodorant"]);
    await page.goto(prefix);
    const action = page.locator(".mobile-contact-action");
    const link = action.getByRole("link", { name: `${label}: 1` });
    for (const width of [320, 375, 430]) {
      await page.setViewportSize({ width, height: 812 });
      await expect(link).toBeVisible();
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const layout = await action.evaluate((element) => {
        const barElement = element.querySelector<HTMLElement>(".mobile-contact-action__bar")!;
        const bar = barElement.getBoundingClientRect();
        const button = element.querySelector("a")!.getBoundingClientRect();
        const footerLinks = [...document.querySelectorAll(".footer-bottom a, .footer-bottom button")];
        const barStyle = getComputedStyle(barElement);
        return {
          fixed: barStyle.position === "fixed",
          transparent: barStyle.backgroundColor === "rgba(0, 0, 0, 0)" && barStyle.borderTopWidth === "0px",
          nearBottom: innerHeight - button.bottom,
          buttonHeight: button.height,
          footerVisible: footerLinks.every((item) => item.getBoundingClientRect().bottom <= button.top),
          overflow: document.documentElement.scrollWidth > innerWidth + 1,
          buttonWithinViewport: button.left >= 0 && button.right <= innerWidth,
          bottom: bar.bottom,
          viewportHeight: innerHeight,
        };
      });
      expect(layout.fixed).toBe(true);
      expect(layout.transparent).toBe(true);
      expect(layout.bottom).toBeCloseTo(layout.viewportHeight, 0);
      expect(layout.nearBottom).toBeLessThanOrEqual(24);
      expect(layout.buttonHeight).toBeGreaterThanOrEqual(52);
      expect(layout.footerVisible).toBe(true);
      expect(layout.buttonWithinViewport).toBe(true);
      expect(layout.overflow).toBe(false);
    }
    await link.click();
    await expect(page).toHaveURL(`${prefix}/selection`);
    await expect(action).toHaveCount(0);
  });
}

test("mobile action hides during navigation and text entry", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "chromium-desktop", "Mobile-only action");
  await seedSelection(page, ["lord-deodorant"]);
  await page.goto("/products");
  const action = page.locator(".mobile-contact-action");
  await expect(action).toBeVisible();
  await page.locator(".mobile-menu-button").click();
  await expect(action).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(action).toBeVisible();
  await page.locator(".mobile-filters-toggle").click();
  await page.getByRole("searchbox").focus();
  await expect(action).toBeHidden();
  await page.getByRole("searchbox").blur();
  await expect(action).toBeVisible();
});

test("mobile action is absent from selection and error pages", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "chromium-desktop", "Mobile-only action");
  await seedSelection(page, ["lord-deodorant"]);
  for (const route of ["/selection", "/missing-page", "/product/not-a-published-product", "/bad-request"]) {
    await page.goto(route);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.locator(".mobile-contact-action")).toHaveCount(0);
  }
});
