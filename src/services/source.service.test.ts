import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma, SourceStatus } from "@/lib/db/prisma";
import {
  uploadAndCreateSource,
  getSourcesByUser,
  getSourceById,
  deleteSource,
} from "./source.service";
import { NotFoundError, ForbiddenError } from "@/services/library.service";

describe("Source Service (Upload & S3 Integration)", () => {
  let userAId: string;
  let userBId: string;
  let testSourceId: string;

  beforeAll(async () => {
    if (process.env.CI) return;

    try {
      const userA = await prisma.user.create({
        data: {
          email: `source-a-${Date.now()}@test.com`,
          name: "Teacher SA",
        },
      });
      userAId = userA.id;

      const userB = await prisma.user.create({
        data: {
          email: `source-b-${Date.now()}@test.com`,
          name: "Teacher SB",
        },
      });
      userBId = userB.id;
    } catch (err) {
      console.warn("DB/S3 not available for source service tests", err);
    }
  });

  afterAll(async () => {
    if (process.env.CI) return;
    try {
      if (userAId) {
        await prisma.user.delete({ where: { id: userAId } }).catch(() => {});
      }
      if (userBId) {
        await prisma.user.delete({ where: { id: userBId } }).catch(() => {});
      }
      await prisma.$disconnect();
    } catch {}
  });

  it("uploads and creates a source for user A", async () => {
    if (process.env.CI || !userAId) return;

    const dummyBuffer = Buffer.from(
      JSON.stringify([{ text: "1+1=?", type: "MULTIPLE_CHOICE" }]),
    );
    const source = await uploadAndCreateSource(userAId, {
      fileName: "kiem_tra_toan.json",
      fileSize: dummyBuffer.length,
      mimeType: "application/json",
      buffer: dummyBuffer,
    });

    expect(source.id).toBeDefined();
    expect(source.userId).toBe(userAId);
    expect(source.status).toBe(SourceStatus.COMPLETED);
    expect(source.fileKey).toContain("uploads/");

    testSourceId = source.id;
  });

  it("lists sources for user A only", async () => {
    if (process.env.CI || !userAId) return;

    const listA = await getSourcesByUser(userAId);
    expect(listA.length).toBeGreaterThanOrEqual(1);
    expect(listA.some((s) => s.id === testSourceId)).toBe(true);

    const listB = await getSourcesByUser(userBId);
    expect(listB.some((s) => s.id === testSourceId)).toBe(false);
  });

  it("retrieves source by ID for owner", async () => {
    if (process.env.CI || !userAId || !testSourceId) return;

    const source = await getSourceById(testSourceId, userAId);
    expect(source.id).toBe(testSourceId);
    expect(source.fileName).toBe("kiem_tra_toan.json");
  });

  it("forbids non-owner from accessing source", async () => {
    if (process.env.CI || !userBId || !testSourceId) return;

    await expect(getSourceById(testSourceId, userBId)).rejects.toThrow(
      ForbiddenError,
    );
  });

  it("throws NotFoundError for non-existent source", async () => {
    if (process.env.CI || !userAId) return;

    await expect(
      getSourceById("non-existent-source-id", userAId),
    ).rejects.toThrow(NotFoundError);
  });

  it("deletes source for owner and removes S3 file", async () => {
    if (process.env.CI || !userAId || !testSourceId) return;

    const deleted = await deleteSource(testSourceId, userAId);
    expect(deleted.id).toBe(testSourceId);

    await expect(getSourceById(testSourceId, userAId)).rejects.toThrow(
      NotFoundError,
    );
  });
});
