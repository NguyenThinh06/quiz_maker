import { expect, test } from "@playwright/test";

test("login and register OTP flow UI verification and screenshots", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  // 1. Kiểm tra trang đăng nhập
  await page.goto("/login");
  await expect(page).toHaveTitle(/Đăng nhập \/ Đăng ký - Quiz Maker/);
  await expect(page.getByRole("heading", { name: "Đăng nhập" })).toBeVisible();

  // Kiểm tra tab đăng nhập và các trường
  await expect(page.locator("#loginEmail")).toBeVisible();
  await expect(page.locator("#loginPassword")).toBeVisible();

  // Lưu screenshot trang Đăng nhập (có Turnstile widget)
  await page.screenshot({
    path: `docs/screenshots/login-${testInfo.project.name}.png`,
    fullPage: true,
  });

  // 2. Chuyển sang Tab Đăng ký
  await page.getByRole("tab", { name: "Đăng ký" }).click();
  await expect(page.locator("#regUsername")).toBeVisible();
  await expect(page.locator("#regEmail")).toBeVisible();
  await expect(page.locator("#regPassword")).toBeVisible();
  await expect(page.locator("#regConfirmPassword")).toBeVisible();

  // Mock API register thành công để test giao diện bước 2 (OTP) mà không phụ thuộc key ngoài
  await page.route("**/api/auth/register", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        requireOtp: true,
        message: "Mã OTP xác thực đã được gửi về email của bạn.",
      }),
    });
  });

  // Nhập thông tin đăng ký để test chuyển sang bước OTP
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  await page.locator("#regUsername").fill(`user_${randomSuffix}`);
  await page.locator("#regEmail").fill(`tester_${randomSuffix}@example.com`);
  await page.locator("#regPassword").fill("Password123!");
  await page.locator("#regConfirmPassword").fill("Password123!");

  // Bấm tiếp tục & nhận mã OTP
  await page.getByRole("button", { name: "Tiếp tục & Nhận mã OTP" }).click();

  // Chờ giao diện bước 2 (OTP) xuất hiện
  await expect(page.locator("#otpCodeInput")).toBeVisible({ timeout: 10000 });
  await expect(page.getByText("Xác thực địa chỉ Email")).toBeVisible();

  // Lưu screenshot bước xác thực OTP
  await page.screenshot({
    path: `docs/screenshots/register-otp-${testInfo.project.name}.png`,
    fullPage: true,
  });

  expect(errors).toEqual([]);
});
