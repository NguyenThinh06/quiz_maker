import { describe, it, expect } from "vitest";
import { uploadSourceInputSchema, MAX_FILE_SIZE } from "./source";

describe("Source Upload Validation Schema", () => {
  it("validates valid Excel, JSON, CSV and Markdown files", () => {
    const validDocs = [
      { fileName: "questions.json", mimeType: "application/json" },
      { fileName: "template.csv", mimeType: "text/csv" },
      { fileName: "notes.md", mimeType: "text/markdown" },
      { fileName: "plain.txt", mimeType: "text/plain" },
      {
        fileName: "questions.xlsx",
        mimeType:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
      { fileName: "questions.xls", mimeType: "application/vnd.ms-excel" },
    ];

    for (const doc of validDocs) {
      const result = uploadSourceInputSchema.safeParse({
        fileName: doc.fileName,
        fileSize: 1024 * 500,
        mimeType: doc.mimeType,
      });
      expect(result.success).toBe(true);
    }
  });

  it("rejects PDF and image files as OCR is postponed", () => {
    const postponedDocs = [
      { fileName: "de_thi.pdf", mimeType: "application/pdf" },
      { fileName: "photo.png", mimeType: "image/png" },
      { fileName: "scan.jpeg", mimeType: "image/jpeg" },
      { fileName: "doc.webp", mimeType: "image/webp" },
    ];

    for (const doc of postponedDocs) {
      const result = uploadSourceInputSchema.safeParse({
        fileName: doc.fileName,
        fileSize: 1024 * 100,
        mimeType: doc.mimeType,
      });
      expect(result.success).toBe(false);
    }
  });

  it("rejects unsupported file formats", () => {
    const invalidFormats = [
      { fileName: "file.docx", mimeType: "application/msword" },
      { fileName: "script.sh", mimeType: "application/x-sh" },
      { fileName: "archive.zip", mimeType: "application/zip" },
    ];

    for (const f of invalidFormats) {
      const result = uploadSourceInputSchema.safeParse({
        fileName: f.fileName,
        fileSize: 1024,
        mimeType: f.mimeType,
      });
      expect(result.success).toBe(false);
    }
  });

  it("rejects files exceeding 10MB", () => {
    const result = uploadSourceInputSchema.safeParse({
      fileName: "huge.pdf",
      fileSize: MAX_FILE_SIZE + 1,
      mimeType: "application/pdf",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain("10MB");
    }
  });

  it("rejects empty file names", () => {
    const result = uploadSourceInputSchema.safeParse({
      fileName: "   ",
      fileSize: 1024,
      mimeType: "application/pdf",
    });

    expect(result.success).toBe(false);
  });
});
