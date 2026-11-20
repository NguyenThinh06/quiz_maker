import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { encode } from "next-auth/jwt";
import { randomUUID } from "node:crypto";

test("Google login renders without hydration errors or a client-only CAPTCHA", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Đăng nhập", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Đăng nhập bằng Google", exact: true }),
  ).toBeEnabled();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: `docs/screenshots/login-${testInfo.project.name}.png`,
    fullPage: true,
  });
  expect(errors).toEqual([]);
});

test("server authorization, question validation, quiz results and blocked sessions", async ({
  page,
  context,
  request,
  baseURL,
}, testInfo) => {
  test.skip(
    process.env.E2E_DATABASE_TESTS !== "true",
    "Requires an explicit test database.",
  );
  test.setTimeout(90_000);
  const secret = process.env.AUTH_SECRET;
  if (!secret || !baseURL)
    throw new Error("Local baseURL and AUTH_SECRET are required.");
  const prisma = new PrismaClient();
  let userId: string | undefined;
  try {
    const user = await prisma.user.create({
      data: {
        name: "Audit teacher",
        email: `e2e-audit-${randomUUID()}@example.test`,
      },
    });
    userId = user.id;
    // The DB role must override a stale ADMIN claim in an otherwise valid token.
    const token = await encode({
      secret,
      salt: "authjs.session-token",
      token: { sub: user.id, id: user.id, role: "ADMIN", isBlocked: false },
    });
    await context.addCookies([
      { name: "authjs.session-token", value: token, url: baseURL },
    ]);
    const session = await context.request.get("/api/auth/session");
    expect((await session.json()).user.role).toBe("USER");
    expect((await context.request.get("/api/admin/users")).status()).toBe(403);
    await page.goto("/login?callbackUrl=https://example.test/outside");
    await expect(page).toHaveURL(`${baseURL}/dashboard`);

    const libraryResponse = await context.request.post("/api/libraries", {
      data: { name: `Audit quiz ${testInfo.project.name}`, isPublic: false },
    });
    expect(libraryResponse.status()).toBe(201);
    const libraryId = (await libraryResponse.json()).data.id;
    const questionResponse = await context.request.post(
      `/api/libraries/${libraryId}/questions`,
      {
        data: {
          text: "2 + 2 bằng mấy?",
          type: "MULTIPLE_CHOICE",
          options: [
            { id: "A", text: "3" },
            { id: "B", text: "4" },
          ],
          correctAnswer: "B",
          orderIndex: 0,
        },
      },
    );
    expect(questionResponse.status()).toBe(201);
    const questionId = (await questionResponse.json()).data.id;
    expect(
      (await request.get(`/api/libraries/${libraryId}/quiz`)).status(),
    ).toBe(403);
    expect(
      (
        await request.patch(`/api/questions/${questionId}`, {
          data: { text: "unauthorized" },
        })
      ).status(),
    ).toBe(401);
    expect(
      (
        await context.request.patch(`/api/questions/${questionId}`, {
          data: { correctAnswer: "Z" },
        })
      ).status(),
    ).toBe(400);
    expect(
      (
        await context.request.patch(`/api/questions/${questionId}`, {
          data: {
            options: [
              { id: "X", text: "X" },
              { id: "Y", text: "Y" },
            ],
          },
        })
      ).status(),
    ).toBe(400);
    expect(
      (await request.get("/api/libraries/public?limit=NaN")).status(),
    ).toBe(400);
    expect(
      (
        await context.request.post(`/api/libraries/${libraryId}/clone`, {
          data: { customName: 42 },
        })
      ).status(),
    ).toBe(400);
    expect(
      (
        await context.request.patch("/api/user/profile", {
          data: "{",
          headers: { "Content-Type": "application/json" },
        })
      ).status(),
    ).toBe(400);

    const answers = [{ questionId, selectedAnswer: "B" }];
    const submitted = await context.request.post(
      `/api/libraries/${libraryId}/quiz`,
      { data: { answers } },
    );
    expect(submitted.status()).toBe(201);
    const result = (await submitted.json()).result;
    expect(result.score).toBe(10);
    expect(
      (await request.get(`/api/attempts/${result.attemptId}`)).status(),
    ).toBe(403);
    expect(
      (await context.request.get(`/api/attempts/${result.attemptId}`)).status(),
    ).toBe(200);
    expect(
      (
        await context.request.post(`/api/libraries/${libraryId}/quiz`, {
          data: { answers: [{ questionId, selectedAnswer: "Z" }] },
        })
      ).status(),
    ).toBe(400);
    expect(
      (
        await context.request.post(`/api/libraries/${libraryId}/quiz`, {
          data: { answers, startedAt: "2999-01-01T00:00:00Z" },
        })
      ).status(),
    ).toBe(400);
    expect(
      (
        await context.request.post(`/api/libraries/${libraryId}/quiz`, {
          data: { answers: [...answers, ...answers] },
        })
      ).status(),
    ).toBe(400);

    expect(
      (
        await context.request.post(`/api/libraries/${libraryId}/public`, {
          data: { isPublic: true },
        })
      ).status(),
    ).toBe(200);
    const publicResponse = await request.get(
      `/api/libraries/public?search=${encodeURIComponent(`Audit quiz ${testInfo.project.name}`)}`,
    );
    expect(publicResponse.status()).toBe(200);
    const publicItems = (await publicResponse.json()).data;
    expect(
      publicItems.some((item: { id: string }) => item.id === libraryId),
    ).toBe(true);
    expect(
      publicItems.find((item: { id: string }) => item.id === libraryId).user,
    ).not.toHaveProperty("email");
    const safeQuiz = await request.get(`/api/libraries/${libraryId}/quiz`);
    expect((await safeQuiz.json()).questions[0]).not.toHaveProperty(
      "correctAnswer",
    );
    const guest = await request.post(`/api/libraries/${libraryId}/quiz`, {
      data: { answers, guestName: "Guest test" },
    });
    expect(guest.status()).toBe(201);
    const guestId = (await guest.json()).result.attemptId;
    expect((await request.get(`/api/attempts/${guestId}`)).status()).toBe(200);
    await page.goto("/explore");
    await expect(
      page.getByText(`Audit quiz ${testInfo.project.name}`, { exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: `docs/screenshots/explore-${testInfo.project.name}.png`,
      fullPage: true,
    });
    await context.request.post(`/api/libraries/${libraryId}/public`, {
      data: { isPublic: false },
    });
    expect((await request.get(`/api/attempts/${guestId}`)).status()).toBe(403);
    expect(
      (await context.request.get(`/api/attempts/${guestId}`)).status(),
    ).toBe(200);

    await prisma.user.update({
      where: { id: user.id },
      data: { role: "ADMIN" },
    });
    expect(
      (await (await context.request.get("/api/auth/session")).json()).user.role,
    ).toBe("ADMIN");
    await prisma.user.update({
      where: { id: user.id },
      data: { role: "USER", isBlocked: true },
    });
    const blocked = await context.request.get("/api/libraries");
    expect(blocked.status()).toBe(403);
    expect(blocked.headers()["content-type"]).toContain("application/json");
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?error=AccountBlocked$/);
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Tài khoản của bạn đã bị khóa" }),
    ).toContainText("Tài khoản của bạn đã bị khóa");
    await page.screenshot({
      path: `docs/screenshots/login-blocked-${testInfo.project.name}.png`,
      fullPage: true,
    });
    await page.getByRole("button", { name: "Đăng xuất", exact: true }).click();
    await expect(page).toHaveURL(`${baseURL}/login`);
    await expect
      .poll(async () => (await context.request.get("/api/auth/session")).json())
      .toBeNull();
  } finally {
    if (userId) await prisma.user.delete({ where: { id: userId } });
    await prisma.$disconnect();
  }
});
