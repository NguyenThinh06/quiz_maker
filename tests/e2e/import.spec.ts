import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { encode } from "next-auth/jwt";
import { randomUUID } from "node:crypto";
import * as XLSX from "xlsx";

// Opt in only against a test database: this suite creates and removes its own user.
test("import, edit, create and append questions for structured and OCR sources", async ({
  page,
  context,
  baseURL,
}, testInfo) => {
  test.skip(
    process.env.E2E_DATABASE_TESTS !== "true",
    "Requires explicit test-database opt-in.",
  );
  test.setTimeout(90_000);
  const secret = process.env.AUTH_SECRET;
  if (!secret || !baseURL)
    throw new Error("AUTH_SECRET and local baseURL are required.");
  const prisma = new PrismaClient();
  let userId: string | undefined;
  try {
    const user = await prisma.user.create({
      data: {
        name: "Import test",
        email: `e2e-import-${randomUUID()}@example.test`,
      },
    });
    userId = user.id;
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
    await page.goto("/import");
    await expect(
      page.getByRole("heading", { name: "Tải tài liệu", exact: true }),
    ).toBeVisible();
    const questions = [
      { text: "2 + 2 bằng mấy?", options: ["3", "4"], correctAnswer: "B" },
    ];
    await page.locator("#file-upload").setInputFiles({
      name: "questions.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(questions)),
    });
    await page
      .getByRole("button", { name: "Nhập tài liệu", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "questions.json", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Xem trước", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Close toast", exact: true })
      .click();
    await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `docs/screenshots/import-${testInfo.project.name}.png`,
      fullPage: true,
    });
    await page.getByRole("link", { name: "Xem trước", exact: true }).click();
    await expect(page).toHaveURL(/\/import\/[^/]+$/);
    const editor = page.getByLabel("Nội dung câu hỏi JSON");
    await expect(editor).toHaveValue(/2 \+ 2/);
    const normalized = JSON.parse(await editor.inputValue());
    normalized[0].explanation = "Hai cộng hai bằng bốn.";
    await editor.fill(JSON.stringify(normalized, null, 2));
    await page
      .getByRole("button", { name: "Lưu văn bản", exact: true })
      .click();
    await expect(
      page.getByText("Đã lưu bản chỉnh sửa văn bản thành công!", {
        exact: true,
      }),
    ).toBeVisible();
    await page.getByRole("tab", { name: /Xem trước câu hỏi/ }).click();
    await expect(
      page.getByText("2 + 2 bằng mấy?", { exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `docs/screenshots/import-preview-${testInfo.project.name}.png`,
      fullPage: true,
    });
    await page
      .getByRole("button", { name: /Tạo bài kiểm tra \(1 câu\)/ })
      .click();
    await page
      .getByRole("button", { name: "Xác nhận tạo thư viện", exact: true })
      .click();
    await expect(page).toHaveURL(/\/library\//);
    await expect(
      page.getByText("2 + 2 bằng mấy?", { exact: true }),
    ).toBeVisible();
    const libraryId = new URL(page.url()).pathname.split("/").pop()!;
    const source = await prisma.source.findFirstOrThrow({
      where: { userId: user.id },
    });
    expect(source.fileKey).toBe("");
    expect(await prisma.question.count({ where: { libraryId } })).toBe(1);

    await page
      .getByRole("button", { name: "Nhập từ tài liệu", exact: true })
      .click();
    await expect(
      page.getByRole("dialog").getByText("questions.json", { exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: `docs/screenshots/library-import-${testInfo.project.name}.png`,
      fullPage: true,
    });
    await page.keyboard.press("Escape");
    await page.goto("/dashboard");
    await page.getByRole("tab", { name: /Tài liệu/ }).click();
    await expect(
      page.getByText("questions.json", { exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: `docs/screenshots/dashboard-sources-${testInfo.project.name}.png`,
      fullPage: true,
    });

    // Exercise real CSV and Excel uploads and append transaction with the same session.
    const rows = [
      ["Câu hỏi", "Loại câu", "Lựa chọn A", "Lựa chọn B", "Đáp án đúng"],
      ["Trái Đất phẳng?", "TRUE_FALSE", "Đúng", "Sai", "false"],
    ];
    for (const bookType of ["csv", "xlsx"] as const) {
      const book = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        book,
        XLSX.utils.aoa_to_sheet(rows),
        "Questions",
      );
      const upload = await context.request.post("/api/sources", {
        multipart: {
          file: {
            name: `questions.${bookType}`,
            mimeType: "application/octet-stream",
            buffer: XLSX.write(book, { type: "buffer", bookType }),
          },
        },
      });
      expect(upload.status()).toBe(201);
      const data = await upload.json();
      const append = await context.request.post(
        `/api/libraries/${libraryId}/import-sources`,
        { data: { sourceIds: [data.data.id] } },
      );
      expect(append.status()).toBe(200);
    }
    expect(await prisma.question.count({ where: { libraryId } })).toBe(3);
    const bad = await context.request.post("/api/sources", {
      multipart: {
        file: {
          name: "notes.txt",
          mimeType: "text/plain",
          buffer: Buffer.from("plain text"),
        },
      },
    });
    expect(bad.status()).toBe(400);
    expect(
      (await context.request.post(`/api/sources/${source.id}/ocr`)).status(),
    ).toBe(400);
    const remove = await context.request.delete(`/api/sources/${source.id}`);
    expect(remove.status()).toBe(200);
    expect(await prisma.question.count({ where: { libraryId } })).toBe(3);
    expect(errors).toEqual([]);
  } finally {
    if (userId) await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  }
});
