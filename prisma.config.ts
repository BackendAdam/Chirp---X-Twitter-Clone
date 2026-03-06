import path from "node:path";
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: path.resolve(import.meta.dirname, ".env.local") });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Use DIRECT_URL for schema operations (db push, migrate) since
    // PgBouncer (DATABASE_URL) doesn't support DDL/prepared statements reliably
    url: process.env["DIRECT_URL"] || process.env["DATABASE_URL"],
  },
});
