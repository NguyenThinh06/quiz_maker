import { expect, test } from "@playwright/test";
import { PrismaClient, SourceStatus } from "@prisma/client";
import { encode } from "next-auth/jwt";
import { randomUUID } from "node:crypto";

test("create library modal keeps long source filenames contained on desktop and mobile", async ({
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
        name: "Dialog Layout Tester",
        email: `e2e-modal-${randomUUID()}@example.test`,
      },
    });
    userId = user.id;

    const samplePayload = JSON.stringify([
      {
        text: "Giá trị của 1 + 1 là bao nhiêu?",
        options: ["1", "2", "3", "4"],
        correctAnswer: "B",
      },
    ]);

    const fileNames = [
      "de-kiem-tra-toan-12-nguyen-khuyen-le-thanh-tong-ma-518.json",
      "on-tap-nguyen-ham-tich-phan-22-cau-v2.json",
      "de-kiem-tra-toan-12-nguyen-khuyen-2026-2027-ma-121.json",
      "de-kiem-tra-nguyen-ham-va-tich-phan-barem-thptqg-2025.json",
    ];

    for (const fileName of fileNames) {
      await prisma.source.create({
        data: {
          userId: user.id,
          fileName,
          fileKey: "",
          fileSize: 25_000,
          mimeType: "application/json",
          status: SourceStatus.COMPLETED,
          rawText: samplePayload,
        },
      });
    }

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

    await page.goto("/dashboard");
    await page.getByRole("tab", { name: /Tài liệu/i }).click();
    await page
      .getByRole("button", { name: /Tạo thư viện từ file này/i })
      .first()
      .click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: /Tạo thư viện câu hỏi mới/i }),
    ).toBeVisible();
    const submitBtn = dialog.getByRole("button", { name: /^Tạo thư viện$/i });
    const cancelBtn = dialog.getByRole("button", { name: /^Hủy$/i });
    await expect(submitBtn).toBeVisible();
    await expect(cancelBtn).toBeVisible();

    await page.evaluate(async () => {
      const dlg = document.querySelector('[role="dialog"]');
      if (!dlg) return;
      await Promise.all(
        dlg.getAnimations({ subtree: true }).map((anim) => anim.finished),
      );
    });

    const layoutCheck = await page.evaluate(() => {
      const dlg = document.querySelector('[role="dialog"]');
      if (!dlg) return { ok: false, reason: "Missing dialog element" };
      const dlgRect = dlg.getBoundingClientRect();
      const offending: string[] = [];

      dlg
        .querySelectorAll("form, input, textarea, button, label, span")
        .forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 && rect.height === 0) return;
          if (rect.right > dlgRect.right + 1 || rect.left < dlgRect.left - 1) {
            offending.push(
              `${el.tagName}.${el.className}: [${rect.left.toFixed(1)}, ${rect.right.toFixed(1)}] vs dialog [${dlgRect.left.toFixed(1)}, ${dlgRect.right.toFixed(1)}]`,
            );
          }
        });

      const submitEl = Array.from(dlg.querySelectorAll("button")).find(
        (b) => b.textContent?.trim() === "Tạo thư viện",
      );
      const submitRect = submitEl?.getBoundingClientRect();
      const submitInViewport = Boolean(
        submitRect &&
        submitRect.top >= 0 &&
        submitRect.bottom <= Math.min(window.innerHeight, dlgRect.bottom) + 1,
      );

      return {
        ok:
          document.documentElement.scrollWidth <= window.innerWidth &&
          dlg.scrollWidth <= dlg.clientWidth + 1 &&
          dlgRect.left >= 0 &&
          dlgRect.right <= window.innerWidth + 1 &&
          dlgRect.height <= window.innerHeight + 1 &&
          submitInViewport &&
          offending.length === 0,
        submitInViewport,
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        dialogOverflowX: dlg.scrollWidth > dlg.clientWidth + 1,
        dlgRect: {
          left: dlgRect.left,
          right: dlgRect.right,
          width: dlgRect.width,
          height: dlgRect.height,
        },
        viewport: {
          width: window.innerWidth,
          height: window.innerHeight,
        },
        offending,
      };
    });

    expect(layoutCheck, JSON.stringify(layoutCheck, null, 2)).toMatchObject({
      ok: true,
    });

    await page.screenshot({
      path: `docs/screenshots/create-library-modal-${testInfo.project.name}.png`,
      animations: "disabled",
    });

    expect(errors).toEqual([]);
  } finally {
    if (userId) {
      await prisma.user.delete({ where: { id: userId } });
    }
    await prisma.$disconnect();
  }
});
