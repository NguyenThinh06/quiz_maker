import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log:
      process.env.NODE_ENV === "development"
        ? ["query", "error", "warn"]
        : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export { PrismaClient, Role, SourceStatus, QuestionType } from "@prisma/client";
export type {
  User,
  Account,
  Session,
  VerificationToken,
  Library,
  Source,
  Question,
  Attempt,
  AttemptAnswer,
} from "@prisma/client";
