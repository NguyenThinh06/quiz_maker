import { z } from "zod";

export const ALLOWED_MIME_TYPES = [
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
  "application/json",
  "text/csv",
] as const;

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const MIME_BY_EXTENSION = {
  xlsx: ALLOWED_MIME_TYPES[0],
  xls: ALLOWED_MIME_TYPES[1],
  json: ALLOWED_MIME_TYPES[2],
  csv: ALLOWED_MIME_TYPES[3],
} as const;

export function sourceMimeType(fileName: string) {
  const extension = fileName.split(".").pop()?.toLowerCase();
  return MIME_BY_EXTENSION[extension as keyof typeof MIME_BY_EXTENSION];
}

export const uploadSourceInputSchema = z
  .object({
    fileName: z.string().trim().min(1, "Tên file không được để trống"),
    fileSize: z
      .number()
      .int()
      .positive("Kích thước file không hợp lệ")
      .max(MAX_FILE_SIZE, "File không được vượt quá 10MB"),
    mimeType: z.enum(ALLOWED_MIME_TYPES, {
      message:
        "Định dạng file không hỗ trợ. Vui lòng tải lên file Excel (.xlsx, .xls), JSON hoặc CSV",
    }),
    libraryId: z.string().trim().optional().nullable(),
  })
  .refine((value) => sourceMimeType(value.fileName) === value.mimeType, {
    message:
      "Tên tệp phải có phần mở rộng Excel (.xlsx, .xls), JSON hoặc CSV phù hợp.",
    path: ["fileName"],
  });

export type UploadSourceInput = z.infer<typeof uploadSourceInputSchema>;
