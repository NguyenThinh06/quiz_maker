import { z } from "zod";

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "application/json",
  "text/csv",
  "text/plain",
  "text/markdown",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-excel",
] as const;

export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export const uploadSourceInputSchema = z.object({
  fileName: z.string().trim().min(1, "Tên file không được để trống"),
  fileSize: z
    .number()
    .int()
    .positive("Kích thước file không hợp lệ")
    .max(MAX_FILE_SIZE, "File không được vượt quá 10MB"),
  mimeType: z.enum(ALLOWED_MIME_TYPES, {
    message:
      "Định dạng file không hỗ trợ. Vui lòng tải lên PDF, Excel (.xlsx, .xls), JSON, CSV, Markdown hoặc hình ảnh (PNG, JPEG, WebP)",
  }),
  libraryId: z.string().trim().optional().nullable(),
});

export type UploadSourceInput = z.infer<typeof uploadSourceInputSchema>;
