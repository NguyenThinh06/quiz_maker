import { expect, test } from "@playwright/test";
import { PrismaClient, SourceStatus } from "@prisma/client";
import { encode } from "next-auth/jwt";
import { randomUUID } from "node:crypto";

test("OCR -> Gemini AI preview UI flow and screenshots", async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  test.skip(
    process.env.E2E_DATABASE_TESTS !== "true",
    "Requires explicit test-database opt-in.",
  );
  test.setTimeout(60_000);
  const secret = process.env.AUTH_SECRET;
  if (!secret || !baseURL) {
    throw new Error("AUTH_SECRET and local baseURL are required.");
  }

  const prisma = new PrismaClient();
  let userId: string | undefined;

  try {
    const user = await prisma.user.create({
      data: {
        name: "OCR UI Tester",
        email: `e2e-ocr-${randomUUID()}@example.test`,
      },
    });
    userId = user.id;

    const source = await prisma.source.create({
      data: {
        userId: user.id,
        fileName: "de_thi_toan_12.pdf",
        fileKey: `ocr-sources/${user.id}/sample.pdf`,
        fileSize: 1_240_000,
        mimeType: "application/pdf",
        status: SourceStatus.PENDING,
        rawText: null,
      },
    });

    const token = await encode({
      secret,
      salt: "authjs.session-token",
      token: {
        sub: user.id,
        id: user.id,
        name: user.name,
        email: user.email,
        role: "USER",
        isBlocked: false,
      },
    });
    await context.addCookies([
      { name: "authjs.session-token", value: token, url: baseURL },
    ]);

    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.route(`**/api/sources/${source.id}/ocr`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ocrEngine: "deepdoc-vietocr",
          source: {
            id: source.id,
            fileName: source.fileName,
            fileSize: source.fileSize,
            mimeType: source.mimeType,
            status: "PROCESSING",
            rawText:
              "Câu 1: Giải phương trình x^2 - 4 = 0\nA. x = 2\nB. x = ±2\nC. x = -2\nD. Vô nghiệm\nĐáp án: B",
            errorMessage: null,
            createdAt: source.createdAt.toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }),
      });
    });

    await page.route(`**/api/sources/${source.id}/parse-ai`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          topic: "Toán học 12",
          questionsCount: 1,
          source: {
            id: source.id,
            fileName: source.fileName,
            fileSize: source.fileSize,
            mimeType: source.mimeType,
            status: "COMPLETED",
            rawText: JSON.stringify(
              [
                {
                  text: "Giải phương trình $x^2 - 4 = 0$",
                  type: "MULTIPLE_CHOICE",
                  points: 1,
                  options: [
                    { id: "A", text: "$x = 2$" },
                    { id: "B", text: "$x = \\pm 2$" },
                    { id: "C", text: "$x = -2$" },
                    { id: "D", text: "Vô nghiệm" },
                  ],
                  correctAnswer: "B",
                  explanation: "$x^2 = 4 \\Leftrightarrow x = \\pm 2$.",
                },
              ],
              null,
              2,
            ),
            errorMessage: null,
            createdAt: source.createdAt.toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }),
      });
    });

    await page.goto(`/import/${source.id}`);
    await expect(
      page.getByRole("button", { name: /Bắt đầu bóc tách văn bản/ }),
    ).toBeVisible();
    await page.screenshot({
      path: `docs/screenshots/import-ocr-step1-${testInfo.project.name}.png`,
      fullPage: true,
    });

    await page
      .getByRole("button", { name: /Bắt đầu bóc tách văn bản/ })
      .click();
    await expect(page.locator("#ocr-raw-text")).toBeVisible();
    await page.screenshot({
      path: `docs/screenshots/import-ocr-step2-${testInfo.project.name}.png`,
      fullPage: true,
    });

    await page
      .getByRole("button", { name: /Phân tích câu hỏi bằng Gemini AI/ })
      .click();
    await expect(
      page.getByRole("button", { name: /Tạo bài kiểm tra \(1 câu\)/ }),
    ).toBeVisible();
    await page.screenshot({
      path: `docs/screenshots/import-ocr-step3-${testInfo.project.name}.png`,
      fullPage: true,
    });

    expect(errors).toEqual([]);
  } finally {
    if (userId) {
      await prisma.user.delete({ where: { id: userId } });
    }
    await prisma.$disconnect();
  }
});
