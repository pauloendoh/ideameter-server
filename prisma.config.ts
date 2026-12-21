import "dotenv/config"
import { defineConfig } from "prisma/config"

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // not env("DATABASE_URL"): that throws when the var is missing,
    // and `prisma generate` (postinstall/build) must work without a database
    url: process.env.DATABASE_URL ?? "",
  },
})
