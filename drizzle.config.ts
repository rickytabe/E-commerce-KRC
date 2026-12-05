import { defineConfig } from "drizzle-kit";

// drizzle-kit doesn't read .env.local; load it when present (local runs).
try {
  process.loadEnvFile(".env.local");
} catch {}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  // Migrations need a direct (unpooled) connection, never the -pooler URL.
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED! },
  strict: true,
});
