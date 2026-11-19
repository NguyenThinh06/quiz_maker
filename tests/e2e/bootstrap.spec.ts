import { expect, test } from "@playwright/test";

test("homepage and liveness endpoint work on the production build", async ({
  page,
  request,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page).toHaveTitle("Quiz Maker");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "vi");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Kiểm tra ứng dụng" }),
  ).toBeFocused();
  await page.screenshot({
    path: `docs/screenshots/bootstrap-${testInfo.project.name}.png`,
    fullPage: true,
  });
  await page.getByRole("link", { name: "Kiểm tra ứng dụng" }).click();
  await expect(page).toHaveURL(/\/api\/health$/);
  const response = await request.get("/api/health");
  expect(response.status()).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
  expect(errors).toEqual([]);
});
