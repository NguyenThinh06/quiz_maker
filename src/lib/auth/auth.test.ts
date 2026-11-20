import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db/prisma";
import type { JWT } from "next-auth/jwt";

const captured = vi.hoisted(() => ({
  authorize: undefined as
    undefined | ((credentials: Record<string, unknown>) => Promise<unknown>),
  jwt: undefined as
    | undefined
    | ((input: { token: JWT; user?: { id: string } }) => Promise<JWT | null>),
}));
vi.mock("next-auth", () => ({
  default: (config: {
    providers: Array<{ authorize?: typeof captured.authorize }>;
    callbacks: { jwt: typeof captured.jwt };
  }) => {
    captured.authorize = config.providers.find(
      (provider) => provider.authorize,
    )?.authorize;
    captured.jwt = config.callbacks.jwt;
    return {};
  },
}));
vi.mock("next-auth/providers/credentials", () => ({
  default: (config: unknown) => config,
}));
import "./auth";

beforeEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("session authorization refresh", () => {
  it("refreshes role, blocked status and profile from the database on an existing token", async () => {
    vi.spyOn(prisma.user, "findUnique").mockResolvedValueOnce({
      id: "user",
      role: "USER",
      isBlocked: true,
      name: "Updated",
      email: "u@example.test",
      image: null,
    } as never);
    expect(
      await captured.jwt!({
        token: { id: "user", role: "ADMIN", isBlocked: false },
      }),
    ).toMatchObject({ role: "USER", isBlocked: true, name: "Updated" });
  });
  it("revokes tokens for deleted accounts and tokens without a user ID", async () => {
    const find = vi
      .spyOn(prisma.user, "findUnique")
      .mockResolvedValueOnce(null);
    expect(
      await captured.jwt!({ token: { id: "removed", role: "ADMIN" } }),
    ).toBeNull();
    expect(await captured.jwt!({ token: {} })).toBeNull();
    expect(find).toHaveBeenCalledTimes(1);
  });
});

describe("demo credential authorization", () => {
  it.each(["production", "test"] as const)(
    "rejects credentials in %s before querying users",
    async (mode) => {
      vi.stubEnv("NODE_ENV", mode);
      const find = vi.spyOn(prisma.user, "findUnique");
      expect(
        await captured.authorize!({
          email: "admin@example.com",
          role: "ADMIN",
        }),
      ).toBeNull();
      expect(find).not.toHaveBeenCalled();
    },
  );

  it("retains development login and respects blocked users", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const user = { id: "demo", isBlocked: false };
    vi.spyOn(prisma.user, "findUnique")
      .mockResolvedValueOnce(user as never)
      .mockResolvedValueOnce({ ...user, isBlocked: true } as never);
    expect(await captured.authorize!({ email: "teacher@example.com" })).toEqual(
      user,
    );
    expect(
      await captured.authorize!({ email: "teacher@example.com" }),
    ).toBeNull();
    vi.unstubAllEnvs();
  });
});
