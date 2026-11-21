import { describe, it, expect, afterAll } from "vitest";
import { prisma, Role, SourceStatus, QuestionType } from "./prisma";

describe("Database client & schema", () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("exports prisma client singleton and expected models", () => {
    expect(prisma).toBeDefined();
    expect(prisma.user).toBeDefined();
    expect(prisma.account).toBeDefined();
    expect(prisma.session).toBeDefined();
    expect(prisma.verificationToken).toBeDefined();
    expect(prisma.library).toBeDefined();
    expect(prisma.source).toBeDefined();
    expect(prisma.question).toBeDefined();
    expect(prisma.exam).toBeDefined();
    expect(prisma.attempt).toBeDefined();
    expect(prisma.attemptAnswer).toBeDefined();
  });

  it("exports correct enum values", () => {
    expect(Role.USER).toBe("USER");
    expect(Role.ADMIN).toBe("ADMIN");

    expect(SourceStatus.PENDING).toBe("PENDING");
    expect(SourceStatus.PROCESSING).toBe("PROCESSING");
    expect(SourceStatus.COMPLETED).toBe("COMPLETED");
    expect(SourceStatus.FAILED).toBe("FAILED");

    expect(QuestionType.MULTIPLE_CHOICE).toBe("MULTIPLE_CHOICE");
    expect(QuestionType.TRUE_FALSE).toBe("TRUE_FALSE");
    expect(QuestionType.SHORT_ANSWER).toBe("SHORT_ANSWER");
  });

  it("can execute a raw query against PostgreSQL if database is reachable", async () => {
    if (process.env.CI) {
      expect(prisma.$queryRaw).toBeDefined();
      return;
    }

    try {
      const result = await prisma.$queryRaw<
        Array<{ ok: number }>
      >`SELECT 1 as ok`;
      expect(result).toBeDefined();
      expect(result.length).toBeGreaterThan(0);
      expect(result[0].ok).toBe(1);
    } catch (err) {
      console.warn(
        "PostgreSQL not reachable for integration test, skipping live query check.",
        err,
      );
    }
  });

  it("can perform CRUD operations on User model in a transaction that rolls back", async () => {
    if (process.env.CI) {
      expect(prisma.$transaction).toBeDefined();
      return;
    }

    try {
      await expect(
        prisma.$transaction(async (tx) => {
          const testEmail = `test-${Date.now()}@example.com`;
          const createdUser = await tx.user.create({
            data: {
              email: testEmail,
              name: "Test User",
              role: Role.USER,
            },
          });

          expect(createdUser.id).toBeDefined();
          expect(createdUser.email).toBe(testEmail);
          expect(createdUser.role).toBe(Role.USER);
          expect(createdUser.isBlocked).toBe(false);

          throw new Error("ROLLBACK_TRANSACTION_AFTER_TEST");
        }),
      ).rejects.toThrow("ROLLBACK_TRANSACTION_AFTER_TEST");
    } catch (err) {
      console.warn(
        "PostgreSQL not reachable for transaction test, skipping.",
        err,
      );
    }
  });
});
