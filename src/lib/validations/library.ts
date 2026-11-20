import { z } from "zod";

export const createLibrarySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Tên thư viện không được để trống")
    .max(100, "Tên thư viện không quá 100 ký tự"),
  topic: z
    .string()
    .trim()
    .max(100, "Chủ đề không quá 100 ký tự")
    .optional()
    .nullable(),
  description: z
    .string()
    .trim()
    .max(500, "Mô tả không quá 500 ký tự")
    .optional()
    .nullable(),
  isPublic: z.boolean().optional(),
});

export const updateLibrarySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Tên thư viện không được để trống")
    .max(100, "Tên thư viện không quá 100 ký tự")
    .optional(),
  topic: z
    .string()
    .trim()
    .max(100, "Chủ đề không quá 100 ký tự")
    .optional()
    .nullable(),
  description: z
    .string()
    .trim()
    .max(500, "Mô tả không quá 500 ký tự")
    .optional()
    .nullable(),
  isPublic: z.boolean().optional(),
});

export const libraryQuerySchema = z.object({
  search: z.string().trim().optional(),
  sortBy: z.enum(["updatedAt", "name", "createdAt"]).default("updatedAt"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type CreateLibraryInput = z.infer<typeof createLibrarySchema>;
export type UpdateLibraryInput = z.infer<typeof updateLibrarySchema>;
export type LibraryQueryInput = z.infer<typeof libraryQuerySchema>;

export const publicLibraryQuerySchema = z.object({
  search: z.string().trim().max(200).optional(),
  topic: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});
