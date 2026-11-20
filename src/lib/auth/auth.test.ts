import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/db/prisma";

const captured = vi.hoisted(() => ({
  authorize: undefined as
    undefined | ((credentials: Record<string, unknown>) => Promise<unknown>),
}));
vi.mock("next-auth", () => ({
  default: (config: {
    providers: Array<{ authorize?: typeof captured.authorize }>;
  }) => {
    captured.authorize = config.providers.find(
      (provider) => provider.authorize,
    )?.authorize;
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
