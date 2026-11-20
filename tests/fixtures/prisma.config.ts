import { defineConfig } from "prisma/config";

// Exercise Prisma's config loader when validating the patched dependencies.
export default defineConfig({ schema: "../../prisma/schema.prisma" });
