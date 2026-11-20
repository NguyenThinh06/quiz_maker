import { expect, test } from "@playwright/test";

test("server authorization protects private pages and allows auth endpoints", async ({
  request,
}) => {
  for (const pathname of [
    "/library/private",
    "/settings",
    "/import",
    "/admin",
  ]) {
    const response = await request.get(pathname, { maxRedirects: 0 });
    expect(response.status()).toBe(307);
    const location = new URL(response.headers().location, response.url());
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("callbackUrl")).toBe(pathname);
  }

  const session = await request.get("/api/auth/session");
  expect(session.status()).toBe(200);
  expect(await session.json()).toBeNull();
});
